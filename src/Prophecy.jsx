import { useLayoutEffect, useRef } from 'react'
import { chapterName, entries, OUTCOMES } from './book.js'
import { cut } from './cut.js'
import { address, LEDGER } from './route.js'
import { Quote } from './Runs.jsx'

/** One line of the sheet: what it is in the margin, and what it says past the rule. */
function Part({ id, label, who, className = '', children }) {
  return (
    <section className={`part ${className}`} aria-labelledby={id}>
      <div className="side">
        <h2 id={id}>{label}</h2>
        {who && <p className="who">{who}</p>}
      </div>
      <div className="body">{children}</div>
    </section>
  )
}

function Quotation({ entry, part, at, label, onFollow }) {
  return (
    <div className="quotation">
      <blockquote>
        <Quote at={at} />
      </blockquote>
      <a className="follow" id={`to-${part}`} href={address(entry.id, part)} aria-describedby={label} onClick={() => onFollow(part)}>
        Read it in {chapterName(at.chapter)}
      </a>
    </div>
  )
}

function Lower({ entry, onFollow, ref }) {
  const { proof = [], gap, joined, note, outcome } = entry
  const unsettled = outcome === 'unsettled'
  const proofs = proof.map((at, i) => (
    <Quotation key={i} entry={entry} part={`proof-${i + 1}`} at={at} label="outcome" onFollow={onFollow} />
  ))
  return (
    <div className="lower" ref={ref}>
      <div className="column">
        <section className="part came" aria-labelledby="outcome">
          <p className="side">What came of it</p>
          <div className="body">
            <h2 id="outcome" className="verdict" tabIndex={-1}>
              {OUTCOMES[outcome]}
            </h2>
            {unsettled && <p>The book never settles this one.{!proof.length && ' There is no passage to show.'}</p>}
            {!unsettled && proofs}
          </div>
        </section>
        {unsettled && proof.length > 0 && (
          <Part id="shows" label="What the book does show">
            {proofs}
          </Part>
        )}
        {gap && (
          <Part id="differs" label="The difference" className="ours">
            <p>{gap}</p>
          </Part>
        )}
        <Part id="note" label="Our note" className="ours">
          <p>{note}</p>
          {joined && (
            <p className="joined">
              {joined === 'stated' ? 'The book itself makes this connection.' : 'The book never makes this connection outright. It is our reading.'}
            </p>
          )}
        </Part>
      </div>
    </div>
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
          {!entry.checked && <p className="unchecked">Not yet checked against the book.</p>}
          <Part id="said" label="As it was said" who={entry.speaker} className="words">
            <Quotation entry={entry} part="words" at={entry.words} label="said" onFollow={onFollow} />
          </Part>
          <Part id="heard" label="As it was heard" who={entry.heard?.by}>
            {entry.heard ? (
              <Quotation entry={entry} part="heard" at={entry.heard} label="heard" onFollow={onFollow} />
            ) : (
              <p>The book doesn’t say how anyone took this.</p>
            )}
          </Part>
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
