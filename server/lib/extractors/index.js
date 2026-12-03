import { textExtractor } from "./text.js"

// Extractors turn one fetched document into segments: [{ text, selector }].
// They depend only on the kind of content, never on where it came from, so a
// transcript extractor (TimeRange) or PDF extractor (Page + TextQuote) added here
// works for every connector that can fetch that kind of file.
const EXTRACTORS = [textExtractor]

const byExtension = new Map()
for (const ex of EXTRACTORS) for (const ext of ex.extensions || []) byExtension.set(ext, ex)

export function extractorFor(doc) {
  if (doc.extractor) return EXTRACTORS.find((e) => e.id === doc.extractor) || null
  const ext = (doc.name || "").split(".").pop().toLowerCase()
  return byExtension.get(ext) || null
}

export function supportedExtensions() {
  return [...byExtension.keys()]
}
