import line from './plates/line.webp?inline'

export function Title({ onOpen }) {
  return (
    <main className="title">
      <div
        className="plate"
        role="img"
        aria-label="Engraving, from inside a whale-boat: a line rises out of its tub, throws one open loop in the air, and runs out taut over the side toward a spout on the horizon."
        style={{ '--plate': `url(${line})` }}
      />
      <h1 tabIndex={-1}>The Omen Ledger</h1>
      <p className="what">
        Prophecies and omens in <em>Moby-Dick</em>, held to the last letter of their word
      </p>
      <div className="warning">
        <p>
          <strong>This gives away the ending.</strong>
        </p>
        <p>It is for people who have read the book, or don’t mind knowing how it comes out.</p>
      </div>
      <button className="act" onClick={onOpen}>
        Open the ledger
      </button>
    </main>
  )
}
