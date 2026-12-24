import { useEffect, useRef, useState } from 'react'
import coffin from './plates/coffin.webp?inline'
import pequod from './plates/pequod.webp?inline'
import sea from './plates/sea.webp?inline'

let last = 0 // how far down she was when she was last in view, so that she can be seen to go

/** The ship at the head of the ledger. She goes down a little with every omen opened, until only her flag is left.
    Then the coffin comes up. */
export function Pequod({ opened, of }) {
  const was = useRef(last)
  const now = opened / of
  const scene = useRef(null)
  const [seen, setSeen] = useState(false)

  // The ledger opens where the reader left it, often far below her. She waits until she is in view.
  useEffect(() => {
    if (!window.IntersectionObserver) return
    const watch = new IntersectionObserver(([{ isIntersecting }]) => isIntersecting && setSeen(true), { threshold: 0.6 })
    watch.observe(scene.current)
    return () => watch.disconnect()
  }, [])
  useEffect(() => {
    if (seen) last = now
  }, [seen, now])

  const state = !opened ? 'under full sail' : opened < of ? 'low in the water' : 'gone down, with only her flag above the water and a coffin afloat'
  return (
    <div
      ref={scene}
      className={seen ? 'pequod seen' : 'pequod'}
      role="img"
      aria-label={`Engraving: the Pequod ${state}, and the white whale’s flukes ahead of her.`}
      style={{ '--was': was.current, '--now': now }}
    >
      <div className="above">
        <img src={pequod} alt="" className="ship" />
        {opened >= of && <img src={coffin} alt="" className="coffin" />}
      </div>
      <img src={sea} alt="" />
    </div>
  )
}
