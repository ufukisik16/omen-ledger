import { entryOf } from './book.js'

const KEY = 'omen-ledger'

/** What this reader has seen: the warning, and which entries they have opened. */
export function recall() {
  try {
    const { warned, opened } = JSON.parse(localStorage.getItem(KEY))
    return { warned: warned === true, opened: Array.isArray(opened) ? opened.filter(entryOf) : [] }
  } catch {
    return { warned: false, opened: [] }
  }
}

export function remember(seen) {
  try {
    localStorage.setItem(KEY, JSON.stringify(seen))
  } catch {
    // Private windows may refuse; the page works without it.
  }
}
