// Turns Project Gutenberg's text of Moby-Dick into ordered sections. No network and no files.

const CHAPTERS = 135

// Slips in the transcription, as [wrong, right]. Everything else is left as Gutenberg has it.
const CORRECTIONS = []

function paragraph(block) {
  const marked = block.trim().replace(/\s+/g, ' ')
  let text = ''
  let open = -1
  const italics = []
  for (const letter of marked) {
    if (letter !== '_') text += letter
    else if (open < 0) open = text.length
    else {
      italics.push([open, text.length])
      open = -1
    }
  }
  if (open >= 0) throw new Error(`Unclosed italics in: ${marked.slice(0, 60)}`)
  return italics.length ? { text, italics } : { text }
}

function section(id, title, body) {
  const paragraphs = body.split(/\n\s*\n/).filter((block) => block.trim()).map(paragraph)
  if (!paragraphs.length) throw new Error(`Nothing was found under "${title}"`)
  return { id, title, paragraphs }
}

/** Where a heading ends and the text under it begins. */
function heading(text, words, from) {
  const at = text.indexOf(words, from)
  if (at < 0) throw new Error(`The heading "${words.trim()}" was not found`)
  return { at, after: at + words.length }
}

export function parse(download) {
  let text = download.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n')
  for (const [wrong, right] of CORRECTIONS) {
    if (text.split(wrong).length !== 2) throw new Error(`Expected "${wrong}" once`)
    text = text.replace(wrong, () => right)
  }

  // The contents list repeats every heading, so the book starts at the last of each.
  const etymology = heading(text, 'ETYMOLOGY.', text.lastIndexOf('ETYMOLOGY.'))
  const extracts = heading(text, 'EXTRACTS.', etymology.after)
  const first = heading(text, 'CHAPTER 1. Loomings', text.lastIndexOf('CHAPTER 1. Loomings'))
  const epilogue = heading(text, '\nEpilogue\n', first.after)
  const end = heading(text, '*** END OF', epilogue.after)

  const chapters = text
    .slice(first.at, epilogue.at)
    .split(/^(?=CHAPTER \d+\. )/m)
    .map((chapter) => {
      const [, number, title, body] = chapter.match(/^CHAPTER (\d+)\. ([^]*?)\n\s*\n([^]*)$/) ?? []
      if (!number) throw new Error(`No text was found under "${chapter.trim().slice(0, 60)}"`)
      return section(Number(number), title.replace(/\s+/g, ' '), body)
    })
  for (let n = 1; n <= Math.max(CHAPTERS, chapters.length); n++) {
    if (chapters[n - 1]?.id !== n || n > CHAPTERS) throw new Error(`Chapter ${n} is missing or out of place`)
  }

  return [
    section('etymology', 'Etymology', text.slice(etymology.after, extracts.at)),
    section('extracts', 'Extracts', text.slice(extracts.after, first.at)),
    ...chapters,
    section('epilogue', 'Epilogue', text.slice(epilogue.after, end.at)),
  ]
}

/** One paragraph to a line, so that a change shows up as a small diff. */
export function toJson(book) {
  const lines = (items) => `[\n${items.join(',\n')}\n]`
  const sections = book.map(({ id, title, paragraphs }) => {
    const text = lines(paragraphs.map((p) => JSON.stringify(p)))
    return `{"id":${JSON.stringify(id)},"title":${JSON.stringify(title)},"paragraphs":${text}}`
  })
  return `${lines(sections)}\n`
}
