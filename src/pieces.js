/** Cuts part of a paragraph into runs of plain and italic text. */
export function runs({ text, italics = [] }, start = 0, end = text.length) {
  const inside = italics.flat().filter((at) => at > start && at < end)
  const cuts = [...new Set([start, ...inside, end])].sort((a, b) => a - b)
  return cuts.slice(1).map((to, i) => ({
    text: text.slice(cuts[i], to),
    italic: italics.some(([a, b]) => a <= cuts[i] && to <= b),
  }))
}
