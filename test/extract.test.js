import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import book from '../data/book.json'
import { parse } from '../scripts/parse.mjs'
import { copyProject } from './copy.js'

/** Rebuilds a download from book.json: a contents list, then the text, then Gutenberg's license. */
function download(sections) {
  const heading = ({ id, title }) =>
    ({ etymology: 'ETYMOLOGY.', extracts: 'EXTRACTS.', epilogue: 'Epilogue' })[id] ?? `CHAPTER ${id}. ${title}`
  const marked = ({ text, italics = [] }) =>
    italics.reduceRight((t, [a, b]) => `${t.slice(0, a)}_${t.slice(a, b)}_${t.slice(b)}`, text)
  return [
    '\uFEFFThe Project Gutenberg eBook\n\nCONTENTS',
    ...sections.map(heading),
    ...sections.flatMap((section) => [heading(section), ...section.paragraphs.map(marked)]),
    '*** END OF THE PROJECT GUTENBERG EBOOK ***',
    'License',
  ]
    .join('\n\n')
    .replace(/\n/g, '\r\n')
}

const good = download(book)

/** Runs the real script in a copy of the project, with Gutenberg's answer replaced. */
function extract(answer, status = 200) {
  const project = copyProject()
  const output = project.path('data/book.json')
  rmSync(output)
  writeFileSync(project.path('answer.txt'), answer)
  writeFileSync(
    project.path('gutenberg.mjs'),
    `import { readFileSync } from 'node:fs'
globalThis.fetch = async () => new Response(readFileSync(new URL('./answer.txt', import.meta.url)), { status: ${status} })`,
  )
  const result = project.run('--import', './gutenberg.mjs', 'scripts/extract.mjs')
  return { ...result, written: existsSync(output) ? readFileSync(output, 'utf8') : null }
}

test('the book is the Etymology, the Extracts, chapters 1 to 135 and the Epilogue, in order', () => {
  const chapters = Array.from({ length: 135 }, (_, i) => i + 1)
  expect(book.map(({ id }) => id)).toEqual(['etymology', 'extracts', ...chapters, 'epilogue'])
  expect(book[2].title).toBe('Loomings.')
  expect(book[2].paragraphs[0].text).toMatch(/^Call me Ishmael\. /)
  expect(book.at(-1).paragraphs.at(-1).text).toMatch(/only found another orphan\.$/)
})

test('parsing keeps the text, and turns underscores into italic ranges', () => {
  const small = structuredClone(book)
  small[3] = { id: 2, title: 'A Long Title', paragraphs: [{ text: 'One two three.', italics: [[4, 7]] }] }
  const parsed = parse(download(small).replaceAll('A Long Title', 'A Long\r\nTitle').replace('One _two_', 'One\r\n_two_'))
  expect(parsed).toEqual(small)
})

test('npm run extract writes the same book.json', () => {
  const { status, written } = extract(good)
  expect(status).toBe(0)
  expect(written).toBe(readFileSync(new URL('../data/book.json', import.meta.url), 'utf8'))
})

test.each([
  ['a failed download', good, 503, 'Gutenberg answered 503'],
  ['a missing chapter', download(book.filter(({ id }) => id !== 77)), 200, 'Chapter 77 is missing'],
  ['a missing last chapter', download(book.filter(({ id }) => id !== 135)), 200, 'Chapter 135 is missing'],
  ['a missing epilogue', download(book.slice(0, -1)), 200, 'was not found'],
  ['a download cut short', good.slice(0, good.length / 2), 200, 'was not found'],
  ['unclosed italics', good.replace('Call me Ishmael', 'Call me _Ishmael'), 200, 'Unclosed italics'],
  ['a changed word', good.replace('Call me Ishmael', 'Call me Ismael'), 200, 'not the text the entries were made on'],
])('%s writes nothing and fails', (_, answer, code, says) => {
  const { status, output, written } = extract(answer, code)
  expect(status).toBe(1)
  expect(output).toContain(says)
  expect(written).toBeNull()
})
