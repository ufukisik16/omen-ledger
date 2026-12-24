import { readFileSync, writeFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { stringify } from 'yaml'
import book from '../data/book.json'
import rawEntries from '../data/entries.yaml'
import { count, locate } from '../src/locate.js'
import { copyProject } from './copy.js'

const named = (entries, id) => entries.find((entry) => entry.id === id)
const broken = (change) => {
  const copy = structuredClone(rawEntries)
  change(copy)
  return locate(book, copy).problems
}

test('every quotation is in its chapter, exactly once', () => {
  const { entries, problems } = locate(book, rawEntries)
  expect(problems).toEqual([])
  entries.forEach((entry, i) => {
    const raw = rawEntries[i]
    const pairs = [
      [entry.words, { chapter: raw.chapter, quote: raw.words }],
      [entry.heard, raw.heard],
      ...(raw.proof ?? []).map((proof, n) => [entry.proof[n], proof]),
    ]
    for (const [at, from] of pairs) {
      if (!from) {
        expect(at).toBeUndefined()
        continue
      }
      expect(at).toMatchObject({ chapter: from.chapter, quote: from.quote })
      const { paragraphs } = book.find((section) => section.id === at.chapter)
      expect(paragraphs[at.paragraph].text.slice(at.start, at.end)).toBe(from.quote)
    }
  })
})

test('the count is of the shipped entries, all of them unchecked', () => {
  expect(count(locate(book, rawEntries).entries)).toEqual({ entries: 42, gaps: 12, unchecked: 42, stop: false })
})

const twice = 'that tempestuous wind' // stands twice in chapter 2

// Each names the entry it breaks, and what the check should say about that entry.
test.each([
  ['words that are absent', 'coffin-inn', (e) => (e.words = 'Paul Coffin'), 'words is found 0 times in chapter 2'],
  ['words that are there twice', 'coffin-inn', (e) => (e.words = twice), 'words is found 2 times in chapter 2'],
  ['a hearing that is absent', 'coffin-inn', (e) => (e.heard.quote = 'no such thing'), 'heard is found 0 times'],
  ['a hearing that is there twice', 'coffin-inn', (e) => (e.heard.quote = twice), 'heard is found 2 times'],
  ['proof that is absent', 'two-horns', (e) => (e.proof[1].quote = 'two did survive'), 'proof 2 is found 0 times in the epilogue'],
  ['proof that is there twice', 'coffin-inn', (e) => (e.proof[0] = { chapter: 2, quote: twice }), 'proof is found 2 times'],
  ['words from another chapter', 'hemp-only', (e) => (e.chapter = 116), 'words is found 0 times in chapter 116'],
  ['a hearing from another chapter', 'hemp-only', (e) => (e.heard.chapter = 116), 'heard is found 0 times in chapter 116'],
  ['proof from another chapter', 'hemp-only', (e) => (e.proof[0].chapter = 134), 'proof is found 0 times in chapter 134'],
  ['chapter 136', 'hemp-only', (e) => (e.chapter = 136), 'words has no such chapter: 136'],
  ['a chapter in the front matter', 'hemp-only', (e) => (e.proof[0].chapter = 'extracts'), 'no such chapter: "extracts"'],
  ['an unknown outcome', 'hemp-only', (e) => (e.outcome = 'maybe'), 'outcome must be'],
  ['a kept prophecy without proof', 'hemp-only', (e) => delete e.proof, 'is kept, so it needs proof'],
  ['a broken prophecy without proof', 'two-horns', (e) => delete e.proof, 'is broken, so it needs proof'],
  ['an empty proof', 'hemp-only', (e) => (e.proof = []), 'proof needs at least one'],
  ['an unsettled entry with a gap', 'tistig', (e) => (e.gap = 'It differs.'), 'unsettled, so it cannot have a gap'],
  ['an unsettled entry with joined', 'tistig', (e) => (e.joined = 'stated'), 'unsettled, so it cannot have joined'],
  ['a gap in a broken prophecy', 'two-horns', (e) => (e.gap = 'It differs.'), 'gap is only for a kept'],
  ['a gap that nobody heard', 'hemp-only', (e) => delete e.heard, 'gap needs heard'],
  ['a blank gap', 'hemp-only', (e) => (e.gap = ''), 'gap is blank'],
  ['no joined', 'hemp-only', (e) => delete e.joined, 'joined must be'],
  ['a blank title', 'hemp-only', (e) => (e.title = ' '), 'title is blank'],
  ['a checked that is not true or false', 'hemp-only', (e) => (e.checked = 'no'), 'checked must be'],
  ['an unknown field', 'hemp-only', (e) => (e.source = 'x'), 'unknown field "source"'],
  ['an unknown field in a hearing', 'hemp-only', (e) => (e.heard.note = 'x'), 'unknown field "heard.note"'],
  ['an unknown field in proof', 'hemp-only', (e) => (e.proof[0].by = 'x'), 'unknown field "proof.by"'],
  ['a hearing without a hearer', 'hemp-only', (e) => delete e.heard.by, 'heard.by is missing'],
  ['a hearing left blank', 'hemp-only', (e) => (e.heard = null), 'heard needs by, chapter and quote'],
])('the check reports %s', (_, id, change, says) => {
  const problems = broken((entries) => change(named(entries, id)))
  expect(problems).toContainEqual(expect.stringContaining(says))
  for (const problem of problems) expect(problem.startsWith(`${id}: `)).toBe(true)
})

test.each(['title', 'chapter', 'speaker', 'words', 'outcome', 'note', 'checked'])('the check reports a missing %s', (field) => {
  expect(broken((entries) => delete named(entries, 'hemp-only')[field])).toContain(`hemp-only: ${field} is missing`)
})

test('an unknown outcome on an unsettled entry is one problem', () => {
  expect(broken((entries) => (named(entries, 'tistig').outcome = 'maybe'))).toEqual(['tistig: outcome must be kept, broken, unsettled'])
})

test('an entry without an id is named by its place', () => {
  expect(broken((entries) => delete entries[1].id)).toEqual(['entry 2: id is missing'])
})

test('the check reports an id used twice', () => {
  expect(broken((entries) => (entries[1].id = 'coffin-inn'))).toEqual(['coffin-inn: id is used twice'])
})

test.each([
  ['chapters', 0],
  ['places in one chapter', rawEntries.findIndex(({ id }) => id === 'pip-sharks')],
])('the check reports entries out of order, by %s', (_, i) => {
  const problems = broken((entries) => entries.splice(i, 2, entries[i + 1], entries[i]))
  expect(problems).toEqual([expect.stringMatching(`^${rawEntries[i].id}: .*list it earlier`)])
})

test('all problems are reported together', () => {
  const problems = broken((entries) => {
    named(entries, 'tistig').words = 'nowhere'
    named(entries, 'hemp-only').outcome = 'maybe'
  })
  expect(problems.map((problem) => problem.split(':')[0])).toEqual(['tistig', 'hemp-only'])
})

const check = (change) => {
  const project = copyProject()
  const file = project.path('data/entries.yaml')
  if (change) writeFileSync(file, change(readFileSync(file, 'utf8')))
  return project.run('scripts/check.mjs')
}

test('npm run check passes the shipped data and prints its counts', () => {
  const { status, output } = check()
  expect(output).toContain('42 entries, every quotation found once (12 passable, 18 good, 25 excellent)')
  expect(output).toContain('42 entries (at least 12), 12 gaps (at least 5)')
  expect(output).toContain('42 of 42 entries are not yet checked')
  expect(output).toContain('The stop rule does not apply.')
  expect(status).toBe(0)
})

test('npm run check fails on every problem at once, a field given twice included', () => {
  const { status, output } = check((yaml) =>
    yaml.replace('“Hemp only can kill thee.”', 'Rope only').replace('  title: A wicked name\n', '$&$&'),
  )
  expect(status).toBe(1)
  expect(output).toContain('hemp-only: words is found 0 times')
  expect(output).toMatch(/tistig: .*unique/)
  expect(output).toContain('2 to fix.')
})

test('npm run check explains a value that starts with an asterisk', () => {
  const { status, output } = check((yaml) => yaml.replace('title: A wicked name', 'title: *wicked name'))
  expect(status).toBe(1)
  expect(output).toContain('Put quotation marks round')
  expect(output).not.toContain('at file:')
})

const gaps = rawEntries.filter((entry) => entry.gap)
const others = rawEntries.filter((entry) => !entry.gap)
const pick = (gapped, plain) => rawEntries.filter((e) => gaps.indexOf(e) < gapped && others.indexOf(e) < plain)

test.each([
  ['11 entries', pick(5, 6), 1],
  ['4 gaps', pick(4, 8), 1],
  ['12 entries and 5 gaps', pick(5, 7), 0],
])('the stop rule, with %s', (_, entries, expected) => {
  const { status, output } = check(() => stringify(entries))
  expect(status).toBe(expected)
  expect(output).toContain(expected ? 'The stop rule applies' : 'The stop rule does not apply')
})
