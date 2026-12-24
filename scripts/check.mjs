// Checks data/entries.yaml against data/book.json, then prints the OKR-1 count and the stop rule.
import { readFileSync } from 'node:fs'
import { parseDocument } from 'yaml'
import { LEVELS, STOP, count, locate } from '../src/locate.js'

const read = (path) => readFileSync(new URL(`../data/${path}`, import.meta.url), 'utf8')

// A field given twice is lost once the YAML is read, so those problems come from the parser.
const document = parseDocument(read('entries.yaml'))
const unreadable = document.errors.map(({ message, pos }) => {
  const entry = document.contents?.items?.find(({ range }) => range && range[0] <= pos[0] && pos[0] < range[2])
  return `${entry?.get?.('id') ?? 'entries.yaml'}: ${message}`
})

// A value that starts with * is read as a YAML alias, and only fails here.
let raw
try {
  raw = document.toJS()
} catch (error) {
  console.error([...unreadable, `entries.yaml: ${error.message}. Put quotation marks round a value that starts with *.`].join('\n'))
  process.exit(1)
}

const { entries, problems } = locate(JSON.parse(read('book.json')), raw)
const all = [...unreadable, ...problems]
if (all.length) {
  console.error(all.join('\n'))
  console.error(`\n${all.length} to fix.`)
  process.exit(1)
}

const total = count(entries)
const levels = Object.entries(LEVELS).map(([level, least]) => `${least} ${level}`).join(', ')
console.log(`OKR-1: ${total.entries} entries, every quotation found once (${levels}).`)
console.log(`Stop rule: ${total.entries} entries (at least ${STOP.entries}), ${total.gaps} gaps (at least ${STOP.gaps}).`)
console.log(`${total.unchecked} of ${total.entries} entries are not yet checked by a person.`)
if (total.stop) {
  console.error('The stop rule applies: stop here.')
  process.exit(1)
}
console.log('The stop rule does not apply.')
