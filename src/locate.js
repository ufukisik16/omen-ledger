// Finds every quotation in its chapter, and says what is wrong with any entry that doesn't hold.

const OUTCOMES = ['kept', 'broken', 'unsettled']
const JOINED = ['stated', 'inferred']
const REQUIRED = ['id', 'title', 'chapter', 'speaker', 'words', 'outcome', 'note', 'checked']
const OPTIONAL = ['heard', 'proof', 'joined', 'gap']
const TEXTS = ['id', 'title', 'speaker', 'note', 'gap']

/** OKR-1's levels, and the numbers below which the project stops. */
export const LEVELS = { passable: 12, good: 18, excellent: 25 }
export const STOP = { entries: 12, gaps: 5 }

const isText = (value) => typeof value === 'string' && value.trim() !== ''
const isMap = (value) => typeof value === 'object' && value !== null && !Array.isArray(value)

function places(paragraphs, quote) {
  const found = []
  paragraphs.forEach(({ text }, paragraph) => {
    for (let at = text.indexOf(quote); at >= 0; at = text.indexOf(quote, at + 1)) {
      found.push({ paragraph, start: at, end: at + quote.length })
    }
  })
  return found
}

export function locate(book, entries) {
  if (!Array.isArray(entries)) return { entries: [], problems: ['the entries are not a list'] }

  // Prophecies are quoted from the story, so not from the Etymology or the Extracts.
  const chapters = new Map(
    book.filter(({ id }) => typeof id === 'number' || id === 'epilogue').map((c) => [c.id, c.paragraphs]),
  )
  const problems = []
  const ids = new Set()

  const located = entries.map((entry, index) => {
    const name = isText(entry?.id) ? entry.id : `entry ${index + 1}`
    const wrong = (what) => void problems.push(`${name}: ${what}`)
    if (!isMap(entry)) return wrong('is not a set of fields')

    const fields = (where, value, required, optional = []) => {
      for (const key of required) if (value[key] == null) wrong(`${where}${key} is missing`)
      for (const key of Object.keys(value)) {
        if (![...required, ...optional].includes(key)) wrong(`unknown field "${where}${key}"`)
      }
    }
    const find = (field, chapter, quote) => {
      if (chapter == null || quote == null) return // already reported as missing
      if (!chapters.has(chapter)) return wrong(`${field} has no such chapter: ${JSON.stringify(chapter)}`)
      if (!isText(quote)) return wrong(`${field} is not a quotation`)
      const found = places(chapters.get(chapter), quote)
      if (found.length === 1) return { chapter, ...found[0], quote }
      const where = chapter === 'epilogue' ? 'the epilogue' : `chapter ${chapter}`
      wrong(`${field} is found ${found.length} times in ${where}, not once: "${quote}"`)
    }

    fields('', entry, REQUIRED, OPTIONAL)
    for (const key of TEXTS) {
      if (key in entry && (key === 'gap' || entry[key] != null) && !isText(entry[key])) wrong(`${key} is blank or not text`)
    }
    if (isText(entry.id)) {
      if (ids.has(entry.id)) wrong('id is used twice')
      ids.add(entry.id)
    }
    if (entry.checked != null && typeof entry.checked !== 'boolean') wrong('checked must be true or false')
    if (entry.outcome != null && !OUTCOMES.includes(entry.outcome)) wrong(`outcome must be ${OUTCOMES.join(', ')}`)

    const result = { ...entry, words: find('words', entry.chapter, entry.words) }

    if ('heard' in entry) {
      const { heard } = entry
      if (!isMap(heard)) result.heard = wrong('heard needs by, chapter and quote')
      else {
        fields('heard.', heard, ['by', 'chapter', 'quote'])
        if (heard.by != null && !isText(heard.by)) wrong('heard.by is blank or not text')
        const place = find('heard', heard.chapter, heard.quote)
        result.heard = place && { by: heard.by, ...place }
      }
    }

    if ('proof' in entry) {
      const { proof } = entry
      if (!Array.isArray(proof) || !proof.length) result.proof = wrong('proof needs at least one quotation')
      else {
        result.proof = proof.map((item, i) => {
          const field = proof.length > 1 ? `proof ${i + 1}` : 'proof'
          if (!isMap(item)) return wrong(`${field} needs chapter and quote`)
          fields(`${field}.`, item, ['chapter', 'quote'])
          return find(field, item.chapter, item.quote)
        })
      }
    }

    if (entry.outcome === 'unsettled') {
      if ('joined' in entry) wrong('is unsettled, so it cannot have joined')
      if ('gap' in entry) wrong('is unsettled, so it cannot have a gap')
    } else if (OUTCOMES.includes(entry.outcome)) {
      if (!('proof' in entry)) wrong(`is ${entry.outcome}, so it needs proof`)
      if (!JOINED.includes(entry.joined)) wrong(`joined must be ${JOINED.join(' or ')}`)
      if ('gap' in entry && entry.outcome === 'broken') wrong('gap is only for a kept prophecy')
      if ('gap' in entry && !('heard' in entry)) wrong('gap needs heard')
    }
    return result
  })

  const order = [...chapters.keys()]
  const placed = located.filter((entry) => entry?.words)
  placed.forEach((entry, i) => {
    if (!i) return
    const { words: a, id } = placed[i - 1]
    const b = entry.words
    const apart = order.indexOf(b.chapter) - order.indexOf(a.chapter) || b.paragraph - a.paragraph || b.start - a.start
    if (apart < 0) problems.push(`${entry.id}: its words come before those of ${id} in the book, so list it earlier`)
  })
  return { entries: located, problems }
}

/** OKR-1's count, for entries that have passed the check, and whether the stop rule applies. */
export function count(entries) {
  const gaps = entries.filter((entry) => 'gap' in entry).length
  return {
    entries: entries.length,
    gaps,
    unchecked: entries.filter((entry) => !entry.checked).length,
    stop: entries.length < STOP.entries || gaps < STOP.gaps,
  }
}
