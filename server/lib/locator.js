// A locator records exactly where a chunk came from, in a provider-neutral shape
// loosely modelled on W3C Web Annotation selectors:
//
//   {
//     provider: "github",                      // which connector can turn it back into a link
//     target:   { ...provider-specific },     // which item (file, video, doc, row)
//     selector: { type: "LineRange", ... },   // which spot inside that item
//   }
//
// Selector types:
//   LineRange  { start, end }              code, plain text            (1-based, inclusive)
//   TimeRange  { start, end }              video, audio, recordings    (seconds)
//   Page       { page }                    PDFs, slides
//   TextQuote  { exact, prefix?, suffix? } docs, web pages             (text fragments)
//   Comment    { id }                      doc / ticket / PR comments
//   Message    { id }                      chat messages
//   Record     { id }                      database rows
//   CellRange  { sheet?, range }           spreadsheets
//
// The model never sees or produces locators; links are always rebuilt from them.

export const lineRange = (start, end = start) => ({ type: "LineRange", start, end })
export const timeRange = (start, end) => ({ type: "TimeRange", start, end })
export const page = (n) => ({ type: "Page", page: n })
export const textQuote = (exact, prefix, suffix) => ({ type: "TextQuote", exact, prefix, suffix })

// Chunks indexed before this format existed store { file_path, branch, start_line, end_line }.
export function normalizeLocator(locator) {
  if (!locator) return null
  if (locator.selector || locator.provider) return locator
  if (locator.file_path) {
    return {
      provider: "github",
      target: { path: locator.file_path, ref: locator.branch },
      selector: locator.start_line ? lineRange(locator.start_line, locator.end_line) : null,
    }
  }
  return null
}

// Standard URL fragments, for connectors whose links follow web conventions.
export function standardFragment(selector) {
  if (!selector) return ""
  switch (selector.type) {
    case "TimeRange": // W3C Media Fragments
      return selector.end != null
        ? `#t=${Math.floor(selector.start)},${Math.ceil(selector.end)}`
        : `#t=${Math.floor(selector.start)}`
    case "Page": // PDF open parameters
      return `#page=${selector.page}`
    case "TextQuote": { // Text Fragments
      const enc = (s) => encodeURIComponent(s).replace(/-/g, "%2D")
      const parts = [
        selector.prefix ? `${enc(selector.prefix)}-,` : "",
        enc(selector.exact),
        selector.suffix ? `,-${enc(selector.suffix)}` : "",
      ]
      return `#:~:text=${parts.join("")}`
    }
    default:
      return ""
  }
}

export function formatSeconds(s) {
  const total = Math.floor(s)
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const sec = String(total % 60).padStart(2, "0")
  return h ? `${h}:${String(m).padStart(2, "0")}:${sec}` : `${m}:${sec}`
}

// Short human label for a selector, used in citation chips.
export function describeSelector(selector) {
  if (!selector) return null
  switch (selector.type) {
    case "LineRange":
      return selector.end && selector.end !== selector.start
        ? `L${selector.start}–L${selector.end}`
        : `L${selector.start}`
    case "TimeRange":
      return selector.end != null
        ? `${formatSeconds(selector.start)}–${formatSeconds(selector.end)}`
        : formatSeconds(selector.start)
    case "Page":
      return `p. ${selector.page}`
    case "TextQuote":
      return `“${selector.exact.slice(0, 40)}${selector.exact.length > 40 ? "…" : ""}”`
    case "Comment":
      return "comment"
    case "Message":
      return "message"
    case "Record":
      return `record ${selector.id}`
    case "CellRange":
      return selector.sheet ? `${selector.sheet}!${selector.range}` : selector.range
    default:
      return null
  }
}
