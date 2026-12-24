import { useEffect } from 'react'
import { chapterOf, quotations } from './book.js'
import { Runs } from './Runs.jsx'

export function Chapter({ entry, part, onBack }) {
  const at = quotations(entry)[part]
  const { id, title, paragraphs } = chapterOf(at.chapter)
  const numbered = typeof id === 'number'

  useEffect(() => {
    const key = (event) => event.key === 'Escape' && onBack()
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [onBack])

  return (
    <main className="book">
      <div className="bar">
        <button className="plain" onClick={onBack}>
          Back to the prophecy
        </button>
        <span aria-hidden="true">{numbered ? `Chapter ${id}` : title}</span>
      </div>
      <article>
        <h1>
          {numbered && <span>Chapter {id} </span>}
          {title}
        </h1>
        {paragraphs.map((paragraph, i) => (
          <p key={i}>
            {i === at.paragraph ? (
              <>
                <Runs paragraph={paragraph} end={at.start} />
                <mark id="passage" tabIndex={-1}>
                  <Runs paragraph={paragraph} start={at.start} end={at.end} />
                </mark>
                <Runs paragraph={paragraph} start={at.end} />
              </>
            ) : (
              <Runs paragraph={paragraph} />
            )}
          </p>
        ))}
      </article>
    </main>
  )
}
