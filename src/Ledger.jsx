import { useRef } from 'react'
import { entries, entryOf, OUTCOMES, speakerOf, speakers } from './book.js'
import doubloon from './plates/doubloon.webp?inline'
import { Pequod } from './Pequod.jsx'
import { address } from './route.js'
import { Quote } from './Runs.jsx'

const FIRST = ['hemp-only', 'never-capsize', 'nothing-but-a-whale', 'hear-me-crack'].map(entryOf).filter(Boolean)
export const NO_FILTER = { search: '', speaker: '', outcome: '' }

// Typed quotes and capitals shouldn't matter.
const plain = (text) => text.toLowerCase().replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, ' ').trim()
const searchable = new Map(entries.map((e) => [e.id, plain(`${e.title} ${e.words.quote} ${e.speaker} chapter ${e.chapter}`)]))

function unchecked() {
  const count = entries.filter((entry) => !entry.checked).length
  if (!count) return null
  if (count === entries.length) return `None of the ${count} entries has been checked against the book yet.`
  return `Entries not yet checked against the book: ${count} of ${entries.length}.`
}

export function Ledger({ opened, filter, onFilter }) {
  const first = useRef(null)
  const sought = plain(filter.search)
  const shown = entries.filter(
    (entry) =>
      searchable.get(entry.id).includes(sought) &&
      (!filter.speaker || speakerOf(entry) === filter.speaker) && (!filter.outcome || entry.outcome === filter.outcome),
  )
  const filtered = Boolean(sought || filter.speaker || filter.outcome)
  const choose = (field) => (event) => onFilter({ ...filter, [field]: event.target.value })
  const warning = unchecked()

  return (
    <main className="ledger">
      <header>
        <h1 tabIndex={-1}>The Omen Ledger</h1>
        <p>
          Prophecies and omens in <em>Moby-Dick</em>, held to the last letter of their word
        </p>
        <p>Choose an omen, read what was said and how it was taken, then see what came of it.</p>
        {warning && <p className="unchecked">{warning}</p>}
      </header>

      <Pequod opened={opened.length} of={entries.length} />

      <section className="first" aria-labelledby="first">
        <div className="prize">
          <h2 id="first">Four to start with</h2>
          <img src={doubloon} alt="The gold doubloon that Ahab nailed to the mast" />
        </div>
        <ul>
          {FIRST.map(({ id, title }) => (
            <li key={id}>
              <a href={address(id)}>{title}</a>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="all">
        <h2 id="all">All the omens</h2>
        <div className="filters">
          <div>
            <label htmlFor="search">Search</label>
            <input id="search" type="search" ref={first} autoComplete="off" placeholder="A word, a name, a chapter" value={filter.search} onChange={choose('search')} />
          </div>
          <div>
            <label htmlFor="speaker">Speaker</label>
            <select id="speaker" value={filter.speaker} onChange={choose('speaker')}>
              <option value="">Anyone</option>
              {speakers.map((speaker) => (
                <option key={speaker}>{speaker}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="outcome">Outcome</label>
            <select id="outcome" aria-describedby="gives-away" value={filter.outcome} onChange={choose('outcome')}>
              <option value="">Any</option>
              {Object.entries(OUTCOMES).map(([outcome, name]) => (
                <option key={outcome} value={outcome}>
                  {name}
                </option>
              ))}
            </select>
            <p id="gives-away">This gives outcomes away.</p>
          </div>
        </div>
        <div className="count">
          <p role="status">
            {!filtered && `${entries.length} entries, in the book’s order${opened.length ? `. You have opened ${opened.length}.` : ''}`}
            {filtered && shown.length > 0 && `${shown.length} of ${entries.length} entries`}
            {filtered && !shown.length && 'No entry matches.'}
          </p>
          {filtered && (
            <button
              className="plain"
              onClick={() => {
                onFilter(NO_FILTER)
                first.current.focus()
              }}
            >
              Show all
            </button>
          )}
        </div>

        {shown.length > 0 && (
          <>
            <div className="row columns" aria-hidden="true">
              <span className="chapter">Chapter</span>
              <span className="said">Words</span>
              <span className="speaker">Speaker</span>
              <span className="outcome">Outcome</span>
            </div>
            <ol>
              {shown.map((entry) => (
                <li key={entry.id} className="row">
                  <span className="chapter">
                    <span className="sr">Chapter </span>
                    {entry.chapter}
                  </span>
                  <div className="said">
                    <h3>
                      <a id={`row-${entry.id}`} href={address(entry.id)}>{entry.title}</a>
                    </h3>
                    <p>
                      <Quote at={entry.words} />
                    </p>
                  </div>
                  <span className="speaker">{entry.speaker}</span>
                  {filter.outcome || opened.includes(entry.id) ? (
                    <span className="outcome">{OUTCOMES[entry.outcome]}</span>
                  ) : (
                    <span className="outcome unopened">Not opened</span>
                  )}
                </li>
              ))}
            </ol>
          </>
        )}
      </section>
    </main>
  )
}
