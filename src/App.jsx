import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { entryOf } from './book.js'
import { Chapter } from './Chapter.jsx'
import { Ledger, NO_FILTER } from './Ledger.jsx'
import { recall, remember } from './memory.js'
import { Prophecy } from './Prophecy.jsx'
import { address, LEDGER, parse } from './route.js'
import { Title } from './Title.jsx'

const BAR = 64 // the height of the bar that stays in view
const here = () => window.location.hash || LEDGER
const scrollTo = (top) => window.scrollTo({ top, behavior: 'instant' })
const inView = (element) => {
  const { top, bottom } = element.getBoundingClientRect()
  return top >= BAR && bottom <= window.innerHeight
}

export function App() {
  const [seen, setSeen] = useState(recall)
  const [hash, setHash] = useState(() => window.location.hash)
  const [filter, setFilter] = useState(NO_FILTER)
  const followed = useRef(null) // the address of the last quotation link used
  const leaving = useRef(false) // so that a second Escape doesn't go back twice
  const places = useRef(new Map()) // how far down each address was left
  const last = useRef(null) // the view before this one

  const route = parse(hash)
  const view = seen.warned ? route.view : 'title'
  const { id, part } = route
  const entry = view === 'entry' || view === 'chapter' ? entryOf(id) : undefined

  useEffect(() => remember(seen), [seen])

  useEffect(() => {
    const before = window.history.scrollRestoration
    window.history.scrollRestoration = 'manual' // the views are changed here, so their places are kept here
    let current = here()
    const change = () => {
      places.current.set(current, window.scrollY)
      current = here()
      leaving.current = false
      // Marked in the history itself, so the way back still holds after a reload.
      if (followed.current === current) window.history.replaceState({ followed: true }, '')
      followed.current = null
      setHash(current)
    }
    window.addEventListener('hashchange', change)
    return () => {
      window.removeEventListener('hashchange', change)
      window.history.scrollRestoration = before
    }
  }, [])

  // After a change of view, the keyboard goes to the heading, the marked passage, or the link that led away.
  useLayoutEffect(() => {
    const from = last.current
    last.current = { view, id, part }
    document.documentElement.dataset.view = view
    document.title = entry ? `${entry.title} | The Omen Ledger` : 'The Omen Ledger'
    if (view === 'chapter') {
      const mark = document.getElementById('passage')
      mark.focus({ preventScroll: true })
      mark.scrollIntoView({ block: 'center', behavior: 'instant' })
      return
    }
    if (!from) return
    const link = view === 'entry' && from.view === 'chapter' && from.id === id && document.getElementById(`to-${from.part}`)
    const row = view === 'ledger' && from.id && document.getElementById(`row-${from.id}`)
    const target = link || row
    if (target) {
      scrollTo(places.current.get(here()) ?? 0)
      target.focus({ preventScroll: true })
      if (!inView(target)) target.scrollIntoView({ block: 'center', behavior: 'instant' })
      return
    }
    scrollTo(0)
    document.querySelector('h1').focus({ preventScroll: true })
  }, [view, id, part, entry])

  const back = useCallback(() => {
    if (leaving.current) return
    leaving.current = true
    if (window.history.state?.followed) window.history.back()
    else window.location.replace(address(id)) // came straight to the chapter, so there is nothing to go back to
  }, [id])

  if (view === 'title') return <Title onOpen={() => setSeen({ ...seen, warned: true })} />
  if (view === 'chapter') return <Chapter key={`${id}/${part}`} entry={entry} part={part} onBack={back} />
  if (view === 'entry') {
    return (
      <Prophecy
        key={id}
        entry={entry}
        open={seen.opened.includes(id)}
        onAsk={() => setSeen({ ...seen, opened: [...new Set([...seen.opened, ...recall().opened, id])] })} // another tab may have opened some
        onFollow={(to) => (followed.current = address(id, to))}
      />
    )
  }
  return <Ledger opened={seen.opened} filter={filter} onFilter={setFilter} />
}
