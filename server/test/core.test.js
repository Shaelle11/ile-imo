import { test } from "node:test"
import assert from "node:assert/strict"

process.env.OAUTH_STATE_SECRET ||= "test-secret"

const { chunkLines, textExtractor } = await import("../lib/extractors/text.js")
const { extractorFor } = await import("../lib/extractors/index.js")
const { buildLink, buildCitation } = await import("../lib/buildLink.js")
const { timeRange, page, textQuote, describeSelector } = await import("../lib/locator.js")
const { createState, verifyState } = await import("../lib/oauthState.js")

const lines = (n, width = 40) => Array.from({ length: n }, (_, i) => `line ${i + 1} `.padEnd(width, "x")).join("\n")

test("chunks cover every line, in order, with real overlap", () => {
  const content = lines(200)
  const chunks = chunkLines(content, { chunkSize: 1000, overlap: 150 })

  assert.ok(chunks.length > 1)
  assert.equal(chunks[0].startLine, 1)
  assert.equal(chunks.at(-1).endLine, 200)
  for (let i = 1; i < chunks.length; i++) {
    assert.ok(chunks[i].startLine > chunks[i - 1].startLine, "makes progress")
    assert.ok(chunks[i].startLine <= chunks[i - 1].endLine, "overlaps the previous chunk")
  }
  // Line numbers match the text.
  for (const c of chunks) {
    const src = content.split("\n").slice(c.startLine - 1, c.endLine).join("\n")
    assert.equal(c.text, src)
  }
})

test("chunker terminates on huge single lines and tiny files", () => {
  assert.equal(chunkLines("x".repeat(5000)).length, 1)
  assert.deepEqual(chunkLines("a\nb").map((c) => [c.startLine, c.endLine]), [[1, 2]])
  assert.ok(chunkLines(["y".repeat(3000), "y".repeat(3000), "y".repeat(3000)].join("\n")).length === 3)
})

test("text extractor drops blank segments and picks by extension", () => {
  assert.equal(textExtractor.extract({ name: "a.md", content: "   \n  " }).length, 0)
  assert.equal(extractorFor({ name: "src/App.jsx" }), textExtractor)
  assert.equal(extractorFor({ name: "logo.png" }), null)
})

test("GitHub links from new-style locators", () => {
  const target = { owner: "o", repo: "r", ref: "dev", path: "src/a b.js" }
  assert.equal(
    buildLink(null, { provider: "github", target, selector: { type: "LineRange", start: 3, end: 9 } }),
    "https://github.com/o/r/blob/dev/src/a%20b.js#L3-L9"
  )
  assert.equal(
    buildLink(null, { provider: "github", target, selector: { type: "LineRange", start: 4, end: 4 } }),
    "https://github.com/o/r/blob/dev/src/a%20b.js#L4"
  )
})

test("GitHub links from legacy locators still work", () => {
  const legacy = { file_path: "README.md", branch: "main", start_line: 1, end_line: 20 }
  assert.equal(buildLink("https://github.com/o/r", legacy), "https://github.com/o/r/blob/main/README.md#L1-L20")
  // Oldest rows had no branch.
  assert.equal(
    buildLink("https://github.com/o/r", { file_path: "x.js", start_line: 2, end_line: 2 }),
    "https://github.com/o/r/blob/HEAD/x.js#L2"
  )
})

test("unknown providers fall back to web-standard fragments", () => {
  const url = "https://media.example.com/lecture.mp4"
  assert.equal(buildLink(url, { provider: "x", selector: timeRange(83.4, 95.2) }), `${url}#t=83,96`)
  assert.equal(buildLink(url, { provider: "x", selector: page(12) }), `${url}#page=12`)
  assert.equal(
    buildLink(url, { provider: "x", selector: textQuote("well-known fact") }),
    `${url}#:~:text=well%2Dknown%20fact`
  )
})

test("citation chips keep the shape the client expects", () => {
  const c = buildCitation(
    {
      source_title: "o/r",
      source_url: "https://github.com/o/r",
      similarity: 0.81234,
      locator: { file_path: "a.js", branch: "main", start_line: 5, end_line: 9 },
    },
    1
  )
  assert.deepEqual(c, {
    index: 1,
    label: "a.js",
    detail: "L5–L9",
    href: "https://github.com/o/r/blob/main/a.js#L5-L9",
    similarity: 0.812,
    source: "o/r",
    provider: "github",
    kind: "LineRange",
    excerpt: null,
  })
  assert.equal(describeSelector(timeRange(3725, 3740)), "1:02:05–1:02:20")
})

test("OAuth state round-trips and rejects tampering", () => {
  const state = createState("user-123", "github")
  assert.equal(verifyState(state, "github"), "user-123")
  assert.equal(verifyState(state, "google"), null)
  assert.equal(verifyState("user-123", "github"), null)

  const [payload, sig] = state.split(".")
  const forged = Buffer.from(JSON.stringify({ u: "victim", p: "github", n: "x", e: Date.now() + 1e6 })).toString("base64url")
  assert.equal(verifyState(`${forged}.${sig}`, "github"), null)
  assert.equal(verifyState(`${payload}.${sig.slice(0, -2)}AA`, "github"), null)
})
