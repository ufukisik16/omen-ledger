import { useRef } from 'react'
import { entries, entryOf, OUTCOMES, speakerOf, speakers } from './book.js'
import { address } from './route.js'
import { Quote } from './Runs.jsx'

const FIRST = ['hemp-only', 'never-capsize', 'nothing-but-a-whale', 'hear-me-crack'].map(entryOf).filter(Boolean)
const NONE = { speaker: '', outcome: '' }

function unchecked() {
  const count = entries.filter((entry) => !entry.checked).length
  if (!count) return null
  if (count === entries.length) return `All ${count} entries were drafted by an AI agent, and no person has checked them yet.`
  return `${count} of the ${entries.length} entries were drafted by an AI agent, and no person has checked them yet.`
}

export function Ledger({ opened, filter, onFilter }) {
  const first = useRef(null)
  const shown = entries.filter(
    (entry) => (!filter.speaker || speakerOf(entry) === filter.speaker) && (!filter.outcome || entry.outcome === filter.outcome),
  )
  const filtered = Boolean(filter.speaker || filter.outcome)
  const choose = (field) => (event) => onFilter({ ...filter, [field]: event.target.value })
  const warning = unchecked()

  return (
    <main className="ledger">
      <header>
        <h1 tabIndex={-1}>Hemp Only</h1>
        <p>
          Prophecies and omens in <em>Moby-Dick</em>, held to the last letter of their word
        </p>
        {warning && <p className="unchecked">{warning}</p>}
      </header>

      <section className="first" aria-labelledby="first">
        <h2 id="first">Four to start with</h2>
        <ul>
          {FIRST.map(({ id, title }) => (
            <li key={id}>
              <a href={address(id)}>{title}</a>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="all">
        <h2 id="all">The ledger</h2>
        <div className="filters">
          <div>
            <label htmlFor="speaker">Speaker</label>
            <select id="speaker" ref={first} value={filter.speaker} onChange={choose('speaker')}>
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
            {!filtered && `${entries.length} entries, in the book’s order`}
            {filtered && shown.length > 0 && `${shown.length} of ${entries.length} entries`}
            {filtered && !shown.length && 'No entry matches both.'}
          </p>
          {filtered && (
            <button
              className="plain"
              onClick={() => {
                onFilter(NONE)
                first.current.focus()
              }}
            >
              Clear the filters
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
                  <span className="outcome">{(filter.outcome || opened.includes(entry.id)) && OUTCOMES[entry.outcome]}</span>
                </li>
              ))}
            </ol>
          </>
        )}
      </section>
    </main>
  )
}
