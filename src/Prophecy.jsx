import { useLayoutEffect, useRef } from 'react'
import { chapterName, entries, OUTCOMES } from './book.js'
import { cut } from './cut.js'
import { address, LEDGER } from './route.js'
import { Quote } from './Runs.jsx'

function Quotation({ entry, part, at, label, onFollow }) {
  return (
    <>
      <blockquote>
        <Quote at={at} />
      </blockquote>
      <a className="follow" id={`to-${part}`} href={address(entry.id, part)} aria-describedby={label} onClick={() => onFollow(part)}>
        Read it in {chapterName(at.chapter)}
      </a>
    </>
  )
}

function Lower({ entry, onFollow, ref }) {
  const { proof = [], gap, joined, note, outcome } = entry
  const unsettled = outcome === 'unsettled'
  return (
    <section className="lower" ref={ref} aria-labelledby="outcome">
      <div className="column">
        <h2 id="outcome" className="verdict" tabIndex={-1}>
          {OUTCOMES[outcome]}
        </h2>
        {unsettled && <p className="settles">The book never settles this one.</p>}
        {unsettled && proof.length > 0 && <h3>What the book does show</h3>}
        {unsettled && !proof.length && <p>There is no passage to show.</p>}
        {proof.map((at, i) => (
          <Quotation key={i} entry={entry} part={`proof-${i + 1}`} at={at} label="outcome" onFollow={onFollow} />
        ))}
        {gap && (
          <>
            <h3>How it differs from what was heard</h3>
            <p>{gap}</p>
          </>
        )}
        {joined && (
          <p className="joined">
            {joined === 'stated' ? 'The book itself makes this connection.' : 'The book never makes this connection outright. It is our reading.'}
          </p>
        )}
        <p className="note">{note}</p>
      </div>
    </section>
  )
}

export function Prophecy({ entry, open, onAsk, onFollow }) {
  const lower = useRef(null)
  const wasOpen = useRef(open)
  const at = entries.indexOf(entry)
  const earlier = entries[at - 1]
  const later = entries[at + 1]

  // When the reader asks, the lower half comes up to meet the cut, and the keyboard goes with it.
  useLayoutEffect(() => {
    if (!open || wasOpen.current) return
    wasOpen.current = true
    const sheet = lower.current
    sheet.classList.add('rising')
    sheet.querySelector('.verdict').focus({ preventScroll: true })
    const top = sheet.offsetTop - window.innerHeight * 0.3 // offsetTop leaves the movement out
    const calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    if (top > window.scrollY) window.scrollTo({ top, behavior: calm ? 'instant' : 'smooth' })
  }, [open])

  return (
    <main className="prophecy" style={cut} data-outcome={open ? entry.outcome : undefined}>
      <nav className="bar" aria-label="Ledger">
        <a href={LEDGER}>Back to the ledger</a>
        <span>
          {at + 1} of {entries.length}
        </span>
      </nav>
      <div className="upper">
        <div className="column">
          <h1 tabIndex={-1}>{entry.title}</h1>
          {!entry.checked && <p className="unchecked">Drafted by an AI agent. Nobody has checked it against the book yet.</p>}
          <section className="words" aria-labelledby="said">
            <h2 id="said">As it was said</h2>
            <p className="who">{entry.speaker}</p>
            <Quotation entry={entry} part="words" at={entry.words} label="said" onFollow={onFollow} />
          </section>
          <section aria-labelledby="heard">
            <h2 id="heard">As it was heard</h2>
            {entry.heard ? (
              <>
                <p className="who">{entry.heard.by}</p>
                <Quotation entry={entry} part="heard" at={entry.heard} label="heard" onFollow={onFollow} />
              </>
            ) : (
              <p>The book doesn’t say how anyone took this.</p>
            )}
          </section>
        </div>
      </div>

      {open ? (
        <Lower entry={entry} onFollow={onFollow} ref={lower} />
      ) : (
        <div className="ask">
          <button className="act" onClick={onAsk}>
            See what came of it
          </button>
        </div>
      )}

      <nav className="along" aria-label="Previous and next">
        {earlier && (
          <a href={address(earlier.id)} rel="prev">
            <span>Previous</span> {earlier.title}
          </a>
        )}
        {later && (
          <a href={address(later.id)} rel="next">
            <span>Next</span> {later.title}
          </a>
        )}
      </nav>
    </main>
  )
}
