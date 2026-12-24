// @vitest-environment jsdom
import { readFileSync } from 'node:fs'
import { act, cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { App } from '../src/App.jsx'
import { chapterOf, entries, entryOf, quotations, speakerOf } from '../src/book.js'
import { runs } from '../src/pieces.js'
import { address, parse } from '../src/route.js'

const KEY = 'omen-ledger'
const ASK = 'See what came of it'

beforeEach(() => {
  localStorage.clear()
  window.history.replaceState(null, '', '#/')
  window.scrollTo = vi.fn()
  Element.prototype.scrollIntoView = vi.fn()
})
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  delete window.matchMedia
  for (const entry of entries) entry.checked = true
})

function open(hash = '#/', { warned = true, opened = [] } = {}) {
  if (warned) localStorage.setItem(KEY, JSON.stringify({ warned, opened }))
  window.history.replaceState(null, '', hash)
  return { user: userEvent.setup(), ...render(<App />) }
}
const go = async (hash) => {
  window.location.hash = hash
  await waitFor(() => expect(document.querySelector('main')).toBeTruthy())
  await act(() => new Promise((done) => setTimeout(done, 20)))
}
const button = (name) => screen.getByRole('button', { name })
const heading = () => document.querySelector('h1').textContent
const text = () => document.body.textContent
const rows = () => [...document.querySelectorAll('li.row')]
const titles = () => rows().map((row) => row.querySelector('h3').textContent)
const outcomes = () => rows().map((row) => row.querySelector('.outcome').textContent)

/** Everything about an entry that the reader has to ask for. */
function expectHidden(entry) {
  for (const hidden of [entry.note, entry.gap, ...(entry.proof ?? []).map(({ quote }) => quote)]) {
    if (hidden) expect(text()).not.toContain(hidden)
  }
  expect(document.querySelector('.lower, .verdict')).toBeNull()
  expect(text()).not.toMatch(/Kept|Broken|Unsettled/)
}

// REQ-04
test.each(['', '#/', '#/hemp-only', '#/hemp-only/proof-1', '#/nonsense'])('the first opening, on "%s", is the title page alone', (hash) => {
  open(hash, { warned: false })
  expect(text()).toContain('This gives away the ending.')
  expect(document.querySelectorAll('main')).toHaveLength(1)
  expect(document.querySelector('.ledger, .prophecy, .book, a, li, blockquote, mark')).toBeNull()
  expect(document.title).toBe('The Omen Ledger')
})

test.each([
  ['#/', '.ledger'],
  ['#/hemp-only', '.prophecy'],
  ['#/hemp-only/words', '.book'],
])('going on from the title page opens %s, and is remembered', async (hash, view) => {
  const { user, unmount } = open(hash, { warned: false })
  await user.click(button('Open the ledger'))
  expect(document.querySelector(view)).toBeTruthy()
  expect(document.activeElement.matches('h1, mark')).toBe(true)
  unmount()
  render(<App />)
  expect(document.querySelector(view)).toBeTruthy()
})

test.each(['{nonsense', 'null', '7', '{"warned":"yes","opened":3}'])('spoiled storage is treated as empty: %s', (value) => {
  localStorage.setItem(KEY, value)
  open('#/', { warned: false })
  expect(button('Open the ledger')).toBeTruthy()
})

test('storage that throws is treated as empty, and the page still works', async () => {
  const refuse = () => {
    throw new Error('refused')
  }
  vi.spyOn(Storage.prototype, 'getItem').mockImplementation(refuse)
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(refuse)
  const { user } = open('#/hemp-only', { warned: false })
  await user.click(button('Open the ledger'))
  await user.click(button(ASK))
  expect(screen.getByRole('heading', { name: 'Kept' })).toBeTruthy()
})

// REQ-05
test.each(entries.map((entry) => [entry.id, entry]))('%s: the words and the hearing come first, the rest on request', async (id, entry) => {
  const { user } = open(address(id))
  expect(heading()).toBe(entry.title)
  const upper = document.querySelector('.upper').textContent
  expect(upper).toContain(entry.words.quote)
  expect(upper).toContain(entry.speaker)
  expect(upper).toContain(`Read it in chapter ${entry.words.chapter}`)
  if (entry.heard) {
    expect(upper).toContain(entry.heard.by)
    expect(upper).toContain(entry.heard.quote)
  } else expect(upper).toContain('The book doesn’t say how anyone took this.')
  expectHidden(entry)

  await user.click(button(ASK))
  const lower = document.querySelector('.lower')
  expect(document.activeElement).toBe(lower.querySelector('h2'))
  expect(lower.querySelector('h2').textContent.toLowerCase()).toBe(entry.outcome)
  expect([...lower.querySelectorAll('blockquote')].map((q) => q.textContent)).toEqual((entry.proof ?? []).map(({ quote }) => quote))
  expect(lower.textContent).toContain(entry.note)
  expect(lower.textContent.includes('The difference')).toBe(Boolean(entry.gap))
  if (entry.gap) expect(lower.textContent).toContain(entry.gap)
  expect(lower.textContent.includes('The book itself makes this connection.')).toBe(entry.joined === 'stated')
  expect(lower.textContent.includes('It is our reading.')).toBe(entry.joined === 'inferred')
  expect(lower.textContent.includes('The book never settles this one.')).toBe(entry.outcome === 'unsettled')
  expect(lower.textContent.includes('There is no passage to show.')).toBe(!entry.proof)
  if (entry.outcome === 'unsettled') expect(lower.textContent).not.toContain('Kept')
})

test('an entry leads to the ones beside it, and to the ledger', async () => {
  const { user } = open(address(entries[0].id))
  expect(screen.queryByRole('link', { name: /^Previous/ })).toBeNull()
  await user.click(screen.getByRole('link', { name: /^Next/ }))
  await waitFor(() => expect(heading()).toBe(entries[1].title))
  expect(document.activeElement).toBe(document.querySelector('h1'))
  expectHidden(entries[1])
  await user.click(screen.getByRole('link', { name: /^Previous/ }))
  await waitFor(() => expect(heading()).toBe(entries[0].title))
  await user.click(screen.getByRole('link', { name: 'Back to the ledger' }))
  await waitFor(() => expect(document.querySelector('.ledger')).toBeTruthy())
  await go(address(entries.at(-1).id))
  expect(screen.queryByRole('link', { name: /^Next/ })).toBeNull()
})

// REQ-06 and INV-1
test('every quotation is marked in its chapter, which is the book word for word, italics included', async () => {
  open('#/')
  for (const entry of entries) {
    for (const [part, at] of Object.entries(quotations(entry))) {
      await go(address(entry.id, part))
      const { paragraphs } = chapterOf(at.chapter)
      const shown = [...document.querySelectorAll('article p')]
      const mark = document.querySelector('mark')
      expect(mark.textContent).toBe(at.quote)
      expect(mark.closest('p')).toBe(shown[at.paragraph])
      expect(document.activeElement).toBe(mark)
      expect(Element.prototype.scrollIntoView.mock.contexts.at(-1)).toBe(mark)
      expect(shown.map((p) => p.textContent)).toEqual(paragraphs.map((p) => p.text))
      const italic = paragraphs.map((p) => (p.italics ?? []).map(([a, b]) => p.text.slice(a, b)).join(''))
      expect(shown.map((p) => [...p.querySelectorAll('em')].map((em) => em.textContent).join(''))).toEqual(italic)
    }
  }
}, 60_000)

const ways = {
  'the button': (user) => user.click(button('Back to the prophecy')),
  Escape: (user) => user.keyboard('{Escape}'),
  'Escape, pressed twice': (user) => user.keyboard('{Escape}{Escape}'),
  'the browser’s Back': () => act(() => window.history.back()),
}
test.each(Object.entries(ways))('%s returns to the same entry, still open, at the link that was followed', async (_, back) => {
  const { user } = open('#/')
  await user.click(screen.getAllByRole('link', { name: 'Hemp only' })[0])
  await user.click(await screen.findByRole('button', { name: ASK }))
  for (const part of ['words', 'heard', 'proof-1']) {
    await user.click(document.getElementById(`to-${part}`))
    await waitFor(() => expect(document.querySelector('mark')).toBeTruthy())
    await back(user)
    await waitFor(() => expect(document.querySelector('.lower')).toBeTruthy())
    await act(() => new Promise((done) => setTimeout(done, 30)))
    expect(heading()).toBe('Hemp only')
    expect(document.activeElement.id).toBe(`to-${part}`)
    expect(document.querySelector('.rising')).toBeNull()
  }
})

test('an entry that was closed is still closed on return', async () => {
  const { user } = open('#/hemp-only')
  await user.click(document.getElementById('to-words'))
  await waitFor(() => expect(document.querySelector('mark')).toBeTruthy())
  await user.keyboard('{Escape}')
  await waitFor(() => expect(document.activeElement.id).toBe('to-words'))
  expectHidden(entryOf('hemp-only'))
})

test('a chapter opened from its own address leads to its entry, without giving it away', async () => {
  const { user } = open('#/hemp-only/proof-1')
  await user.click(button('Back to the prophecy'))
  await waitFor(() => expect(heading()).toBe('Hemp only'))
  expect(document.activeElement).toBe(document.querySelector('h1'))
  expectHidden(entryOf('hemp-only'))
})

// REQ-07
test('the ledger lists every entry in order, with outcomes only for those opened', () => {
  open('#/', { opened: ['hemp-only', 'left-arm', 'no-such-entry'] })
  expect(titles()).toEqual(entries.map(({ title }) => title))
  expect(rows().map((row) => row.querySelector('.said p').textContent)).toEqual(entries.map(({ words }) => words.quote))
  const expected = { 'hemp-only': 'Kept', 'left-arm': 'Unsettled' }
  expect(outcomes()).toEqual(entries.map(({ id }) => expected[id] ?? 'Not opened'))
  const first = within(screen.getByRole('region', { name: 'Four to start with' }))
  expect(first.getAllByRole('link').map((a) => a.getAttribute('href'))).toEqual(['#/hemp-only', '#/never-capsize', '#/nothing-but-a-whale', '#/hear-me-crack'])
})

test('the filters narrow the list and count it, and an outcome shows only when asked for', async () => {
  const { user } = open('#/')
  const speaker = screen.getByLabelText('Speaker')
  const outcome = screen.getByLabelText('Outcome')
  const expectOnly = (keep) => {
    const some = entries.filter(keep)
    expect(titles()).toEqual(some.map(({ title }) => title))
    expect(screen.getByRole('status').textContent).toBe(`${some.length} of 42 entries`)
  }
  await user.selectOptions(speaker, 'Ahab')
  expectOnly((e) => speakerOf(e) === 'Ahab')
  expect(new Set(outcomes())).toEqual(new Set(['Not opened']))
  await user.selectOptions(outcome, 'broken')
  expectOnly((e) => speakerOf(e) === 'Ahab' && e.outcome === 'broken')
  expect(new Set(outcomes())).toEqual(new Set(['Broken']))
  await user.selectOptions(speaker, '')
  expectOnly((e) => e.outcome === 'broken')

  await user.selectOptions(speaker, 'Fedallah')
  expect(rows()).toHaveLength(0)
  expect(screen.getByRole('status').textContent).toBe('No entry matches.')
  await user.click(button('Show all'))
  expect(rows()).toHaveLength(42)
  expect(new Set(outcomes())).toEqual(new Set(['Not opened']))
  expect(document.activeElement).toBe(screen.getByLabelText('Search'))
})

test('entries are called unchecked for as long as the data says so', () => {
  for (const entry of entries) entry.checked = false
  open('#/').unmount()
  render(<App />)
  expect(text()).toContain('None of the 42 entries has been checked against the book yet.')
  cleanup()
  entryOf('hemp-only').checked = true
  render(<App />)
  expect(text()).toContain('Entries not yet checked against the book: 41 of 42.')
  cleanup()
  open('#/hemp-only').unmount()
  const { unmount } = render(<App />)
  expect(text()).not.toContain('Not yet checked')
  unmount()
  open('#/never-capsize')
  expect(text()).toContain('Not yet checked against the book.')
  cleanup()
  for (const entry of entries) entry.checked = true
  open('#/')
  expect(text()).not.toMatch(/checked against the book/)
})

// REQ-09
test.each([
  [true, 'instant'],
  [false, 'smooth'],
])('with reduced motion %s, asking scrolls %s', async (matches, behavior) => {
  window.matchMedia = () => ({ matches })
  vi.spyOn(HTMLElement.prototype, 'offsetTop', 'get').mockReturnValue(2000)
  const { user } = open('#/hemp-only')
  await user.click(button(ASK))
  expect(window.scrollTo).toHaveBeenLastCalledWith(expect.objectContaining({ behavior }))
})

test('the keyboard alone opens an entry and asks', async () => {
  const { user } = open('#/')
  await user.tab()
  expect(document.activeElement.textContent).toBe('Hemp only')
  await user.keyboard('{Enter}')
  const ask = await screen.findByRole('button', { name: ASK })
  while (document.activeElement !== ask) await user.tab()
  await user.keyboard('{Enter}')
  expect(document.activeElement.textContent).toBe('Kept')
})

test.each(['#/nonsense', '#/hemp-only/proof-2', '#/left-arm/proof-1', '#/hemp-only/constructor', '#/hemp-only/words/x', '#/%', '#x', ''])(
  'the unknown address "%s" is the ledger',
  (hash) => {
    expect(parse(hash)).toEqual({ view: 'ledger' })
    open(hash)
    expect(rows()).toHaveLength(42)
  },
)

test('italics that cross the edge of a quotation are kept on both sides', () => {
  const paragraph = { text: 'abcdef', italics: [[1, 4]] }
  const show = (...range) => runs(paragraph, ...range).map((r) => (r.italic ? `_${r.text}_` : r.text)).join('')
  expect([show(0, 2), show(2, 5), show(5)]).toEqual(['a_b_', '_cd_e', 'f'])
})

test('going back to the ledger puts the keyboard on the entry just read', async () => {
  open()
  await go('#/left-arm')
  await go('#/')
  expect(document.activeElement.textContent).toBe('Elijah’s left arm')
})

test('entries opened in another tab are not forgotten', async () => {
  const { user } = open('#/left-arm')
  localStorage.setItem(KEY, JSON.stringify({ warned: true, opened: ['hemp-only'] }))
  await user.click(button(ASK))
  expect(JSON.parse(localStorage.getItem(KEY)).opened.sort()).toEqual(['hemp-only', 'left-arm'])
})

test('the search finds titles, words, speakers and chapters, however they are typed', async () => {
  const { user } = open('#/')
  const search = screen.getByLabelText('Search')
  for (const [typed, id] of [['HEMP  only', 'hemp-only'], ["elijah's left", 'left-arm'], ['chapter 117', 'hemp-only'], ['gayhead', 'tistig']]) {
    await user.clear(search)
    await user.type(search, typed)
    expect(titles()).toContain(entryOf(id).title)
    expect(rows().length).toBeLessThan(42)
  }
  await user.clear(search)
  await user.type(search, 'zzz')
  expect(screen.getByRole('status').textContent).toBe('No entry matches.')
  await user.clear(search)
  await user.type(search, ' ')
  expect(rows()).toHaveLength(42)
})

test('nothing that holds text is masked, because Safari can drop a mask and the text with it', () => {
  const rules = readFileSync('src/style.css', 'utf8').match(/[^{}]+\{[^{}]*\bmask[^{}]*\}/g)
  expect(rules.length).toBeGreaterThan(0)
  for (const rule of rules) expect(rule.replace(/\/\*[\s\S]*?\*\//g, '').trim()).toMatch(/^\.plate \{/)
})

test('the Pequod goes down as the omens are opened', () => {
  const ship = () => screen.getByRole('img', { name: /Pequod/ })
  open('#/')
  expect(ship().style.getPropertyValue('--now')).toBe('0')
  cleanup()
  open('#/', { opened: entries.slice(0, 21).map(({ id }) => id) })
  expect(ship().style.getPropertyValue('--now')).toBe('0.5')
  cleanup()
  open('#/', { opened: entries.slice(1).map(({ id }) => id) })
  expect(document.querySelector('.coffin')).toBeNull()
  cleanup()
  open('#/', { opened: entries.map(({ id }) => id) })
  expect(ship().getAttribute('aria-label')).toContain('only her flag')
  expect(document.querySelector('.coffin')).toBeTruthy()
})
