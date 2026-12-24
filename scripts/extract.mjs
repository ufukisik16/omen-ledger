// Writes data/book.json: Moby-Dick as ordered chapters and paragraphs, from Project Gutenberg #2701.
import { createHash } from 'node:crypto'
import { writeFileSync } from 'node:fs'
import { parse, toJson } from './parse.mjs'

const SOURCE = 'https://www.gutenberg.org/cache/epub/2701/pg2701.txt'
const FINGERPRINT = '18d5831771621abc6ff6772452a927b76e239a8a9a683fc38e4f195e47ef61ff'

try {
  const response = await fetch(SOURCE)
  if (!response.ok) throw new Error(`Gutenberg answered ${response.status}`)
  const book = parse(await response.text())
  const json = toJson(book)
  const fingerprint = createHash('sha256').update(json).digest('hex')
  if (process.argv.includes('--fingerprint')) console.log(fingerprint)
  else if (fingerprint !== FINGERPRINT) throw new Error('This is not the text the entries were made on')
  else {
    writeFileSync(new URL('../data/book.json', import.meta.url), json)
    const paragraphs = book.reduce((sum, section) => sum + section.paragraphs.length, 0)
    console.log(`Wrote ${book.length} sections, ${paragraphs} paragraphs, to data/book.json`)
  }
} catch (error) {
  console.error(`${error.message}. Nothing was written.`)
  process.exitCode = 1
}
