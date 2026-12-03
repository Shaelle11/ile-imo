import { lineRange } from "../locator.js"

// Splits text into ~chunkSize-character segments on line boundaries, with roughly
// `overlap` characters repeated between neighbours so an answer that straddles a
// boundary is still retrievable. Each segment carries its 1-based line range.
export function chunkLines(content, { chunkSize = 1000, overlap = 150 } = {}) {
  const lines = content.split("\n")
  const chunks = []
  let start = 0

  while (start < lines.length) {
    let end = start
    let length = 0
    while (end < lines.length) {
      length += lines[end].length + 1
      end++
      if (length >= chunkSize) break
    }

    chunks.push({ text: lines.slice(start, end).join("\n"), startLine: start + 1, endLine: end })
    if (end >= lines.length) break

    // Step back over trailing lines until we've covered `overlap` characters,
    // but always start after the previous chunk's first line so we make progress.
    let next = end
    let back = 0
    while (next - 1 > start && back < overlap) {
      next--
      back += lines[next].length + 1
    }
    start = next
  }

  return chunks
}

export const textExtractor = {
  id: "text",
  extensions: ["md", "txt", "js", "jsx", "mjs", "cjs", "ts", "tsx", "py", "json", "go", "rs", "java", "rb", "php", "cs", "c", "h", "cpp", "sql", "yml", "yaml", "toml", "html", "css"],
  extract(doc, options) {
    return chunkLines(doc.content, options)
      .filter((c) => c.text.trim())
      .map((c) => ({ text: c.text, selector: lineRange(c.startLine, c.endLine) }))
  },
}
