// Matches [1], [2, 3], [1,2,4] — the forms models use for inline citations.
const MARKER = /\[(\d+(?:\s*,\s*\d+)*)\]/g
// Fenced blocks and inline code, which must not be rewritten (arr[1] is not a citation).
const CODE = /(```[\s\S]*?```|`[^`\n]*`)/

function outsideCode(text, fn) {
  return text
    .split(CODE)
    .map((part, i) => (i % 2 === 1 ? part : fn(part)))
    .join("")
}

const parseNums = (s) => s.split(",").map((n) => Number(n.trim()))

// Keeps only the sources the answer actually cites, numbered in order of first use,
// and rewrites the markers to match. If the answer cites nothing, returns it unchanged
// with no citations, so an "I couldn't find that" reply doesn't show unrelated links.
export function renumberCitations(answer, citations) {
  const order = []
  outsideCode(answer, (part) => {
    for (const m of part.matchAll(MARKER)) {
      for (const n of parseNums(m[1])) {
        if (n >= 1 && n <= citations.length && !order.includes(n)) order.push(n)
      }
    }
    return part
  })

  if (order.length === 0) return { answer, citations: [] }

  const newIndex = new Map(order.map((old, i) => [old, i + 1]))
  const text = outsideCode(answer, (part) =>
    part.replace(MARKER, (m, nums) => {
      const mapped = parseNums(nums).map((n) => newIndex.get(n)).filter(Boolean)
      return mapped.length ? mapped.map((n) => `[${n}]`).join("") : m
    })
  )

  return { answer: text, citations: order.map((old, i) => ({ ...citations[old - 1], index: i + 1 })) }
}

// A short preview of the cited passage for the UI.
export function excerpt(content, { maxLines = 8, maxChars = 420 } = {}) {
  const lines = content.replace(/\r/g, "").split("\n")
  while (lines.length && !lines[0].trim()) lines.shift()
  let text = lines.slice(0, maxLines).join("\n")
  const truncated = lines.length > maxLines || text.length > maxChars
  if (text.length > maxChars) text = text.slice(0, maxChars)
  return truncated ? `${text.trimEnd()}\n…` : text.trimEnd()
}
