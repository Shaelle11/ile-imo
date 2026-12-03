import { normalizeLocator, lineRange } from "./locator.js"

const targetKey = (loc) => `${loc.provider}:${JSON.stringify(loc.target)}`

// Neighbouring or overlapping chunks of the same file come back as separate hits;
// merge them into one passage so the answer cites one coherent range, not three.
export function mergeAdjacent(chunks) {
  const kept = []
  for (const chunk of chunks) {
    const loc = normalizeLocator(chunk.locator)
    const sel = loc?.selector
    const into =
      sel?.type === "LineRange" &&
      kept.find((k) => {
        const ks = k.locator.selector
        return (
          ks?.type === "LineRange" &&
          targetKey(k.locator) === targetKey(loc) &&
          sel.start <= ks.end + 1 &&
          ks.start <= sel.end + 1
        )
      })

    if (!into) {
      kept.push({ ...chunk, locator: loc || chunk.locator })
      continue
    }

    const ks = into.locator.selector
    const [first, second] = ks.start <= sel.start ? [into, { ...chunk, locator: loc }] : [{ ...chunk, locator: loc }, into]
    const a = first.locator.selector
    const b = second.locator.selector
    const bLines = second.content.split("\n")
    const skip = Math.max(0, a.end - b.start + 1)
    const content = b.end <= a.end ? first.content : [first.content, ...bLines.slice(skip)].join("\n")

    into.content = content
    into.locator = { ...into.locator, selector: lineRange(Math.min(a.start, b.start), Math.max(a.end, b.end)) }
    into.similarity = Math.max(into.similarity ?? 0, chunk.similarity ?? 0)
  }
  return kept
}
