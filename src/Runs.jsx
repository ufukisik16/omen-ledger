import { Fragment } from 'react'
import { chapterOf } from './book.js'
import { runs } from './pieces.js'

/** Part of a paragraph, or all of it, with the book's italics. */
export const Runs = ({ paragraph, start, end }) =>
  runs(paragraph, start, end).map((run, i) => (run.italic ? <em key={i}>{run.text}</em> : <Fragment key={i}>{run.text}</Fragment>))

/** A located quotation, as the book prints it. */
export const Quote = ({ at }) => <Runs paragraph={chapterOf(at.chapter).paragraphs[at.paragraph]} start={at.start} end={at.end} />
