import { entryOf, quotations } from './book.js'

export const LEDGER = '#/'
export const address = (id, part) => (part ? `#/${id}/${part}` : `#/${id}`)

/** Reads a hash address. Whatever it can't place is the ledger. */
export function parse(hash) {
  const [, id, part, ...rest] = hash.split('/')
  const entry = entryOf(id)
  if (!entry || rest.length) return { view: 'ledger' }
  if (part === undefined) return { view: 'entry', id }
  return Object.hasOwn(quotations(entry), part) ? { view: 'chapter', id, part } : { view: 'ledger' }
}
