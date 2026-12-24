import book from '../data/book.json'
import rawEntries from '../data/entries.yaml'
import { locate } from './locate.js'

const { entries, problems } = locate(book, rawEntries)
if (problems.length) throw new Error(problems.join('\n'))

const chapters = new Map(book.map((chapter) => [chapter.id, chapter]))

export { entries }
export const chapterOf = (id) => chapters.get(id)
export const entryOf = (id) => entries.find((entry) => entry.id === id)

/** "chapter 117", or "the epilogue". */
export const chapterName = (id) => (id === 'epilogue' ? 'the epilogue' : `chapter ${id}`)

/** Who speaks, without what is said about them: "Ahab, to Starbuck" is Ahab. */
export const speakerOf = (entry) => entry.speaker.split(',')[0]
export const speakers = [...new Set(entries.map(speakerOf))].sort((a, b) => a.localeCompare(b, 'en'))

export const OUTCOMES = { kept: 'Kept', broken: 'Broken', unsettled: 'Unsettled' }

/** An entry's quotations, by the name each has in its address. */
export const quotations = (entry) => ({
  words: entry.words,
  ...(entry.heard && { heard: entry.heard }),
  ...Object.fromEntries((entry.proof ?? []).map((proof, i) => [`proof-${i + 1}`, proof])),
})
