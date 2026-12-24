// The indenture's wavy cut, drawn once. It shapes the foot of the upper half and the head of the
// lower, so the two can only fit each other. The tile repeats without a break.

const WIDE = 760
const HIGH = 44
const CURVE =
  'C22 6 48 4 70 20S112 42 138 30 176 4 206 8 250 38 280 38 318 16 346 10 392 24 416 36 462 34 486 16 526 2 552 14 590 42 620 38 660 10 688 8 738 38 760 22'

const tile = (inside) =>
  `url("data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDE}" height="${HIGH}" viewBox="0 0 ${WIDE} ${HIGH}">${inside}</svg>`,
  )}")`

// Paper up to the curve, with its laid lines, and the inked edge. These are drawn, not masked: Safari
// has been seen to drop part of a mask, and the text under it goes too.
// Everything runs past the sides of the tile, or a faint seam shows where it repeats.
const LAID = Array.from({ length: HIGH / 4 }, (_, i) => `M-9 ${i * 4 + 0.5}H${WIDE + 9}`).join('')
const edge = (side) => {
  const paper = `M-9 ${side}V22H0${CURVE}H${WIDE + 9}V${side}z`
  return tile(
    `<clipPath id="c"><path d="${paper}"/></clipPath><path d="${paper}" fill="#e9f0f2"/>` +
      `<path d="${LAID}" clip-path="url(#c)" stroke="#c3d2d8" stroke-opacity=".28"/>` +
      `<path d="M0 22${CURVE}" fill="none" stroke="#2a1f18" stroke-width="2.5" stroke-linecap="square"/>`,
  )
}

export const cut = {
  '--cut-wide': `${WIDE}px`,
  '--cut-high': `${HIGH}px`,
  '--cut-above': edge(0),
  '--cut-below': edge(HIGH),
}
