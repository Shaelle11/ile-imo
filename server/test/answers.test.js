import { test } from "node:test"
import assert from "node:assert/strict"
import { renumberCitations, excerpt } from "../lib/citations.js"
import { mergeAdjacent } from "../lib/merge.js"

const cites = [1, 2, 3, 4].map((n) => ({ index: n, label: `file${n}` }))

test("keeps only cited sources, numbered by first use", () => {
  const { answer, citations } = renumberCitations("Auth is in X [3]. Tokens live in Y [1, 3].", cites)
  assert.equal(answer, "Auth is in X [1]. Tokens live in Y [2][1].")
  assert.deepEqual(citations.map((c) => [c.index, c.label]), [[1, "file3"], [2, "file1"]])
})

test("leaves code untouched and ignores out-of-range numbers", () => {
  const input = "Use `arr[2]` here [2].\n```js\nx = y[1]\n```\nSee [9]."
  const { answer, citations } = renumberCitations(input, cites)
  assert.equal(answer, "Use `arr[2]` here [1].\n```js\nx = y[1]\n```\nSee [9].")
  assert.deepEqual(citations.map((c) => c.label), ["file2"])
})

test("an answer with no citations shows no sources", () => {
  const { answer, citations } = renumberCitations("I couldn't find that.", cites)
  assert.equal(answer, "I couldn't find that.")
  assert.deepEqual(citations, [])
})

test("excerpt trims to a preview", () => {
  assert.equal(excerpt("\n\na\nb"), "a\nb")
  const long = Array.from({ length: 20 }, (_, i) => `line ${i}`).join("\n")
  assert.ok(excerpt(long).endsWith("\n…"))
  assert.equal(excerpt(long).split("\n").length, 9)
})

const chunk = (path, start, end, extra = {}) => ({
  content: Array.from({ length: end - start + 1 }, (_, i) => `L${start + i}`).join("\n"),
  locator: { provider: "github", target: { owner: "o", repo: "r", ref: "main", path }, selector: { type: "LineRange", start, end } },
  ...extra,
})

test("merges overlapping and adjacent ranges of the same file", () => {
  const merged = mergeAdjacent([chunk("a.js", 10, 20, { similarity: 0.7 }), chunk("a.js", 18, 30, { similarity: 0.9 }), chunk("a.js", 31, 35)])
  assert.equal(merged.length, 1)
  assert.deepEqual(merged[0].locator.selector, { type: "LineRange", start: 10, end: 35 })
  assert.equal(merged[0].content, Array.from({ length: 26 }, (_, i) => `L${10 + i}`).join("\n"))
  assert.equal(merged[0].similarity, 0.9)
})

test("keeps separate files and distant ranges apart, in rank order", () => {
  const merged = mergeAdjacent([chunk("a.js", 50, 60), chunk("b.js", 1, 10), chunk("a.js", 1, 10)])
  assert.deepEqual(merged.map((m) => [m.locator.target.path, m.locator.selector.start]), [["a.js", 50], ["b.js", 1], ["a.js", 1]])
})

test("merges when the later-ranked chunk comes first in the file", () => {
  const merged = mergeAdjacent([chunk("a.js", 20, 30), chunk("a.js", 12, 22)])
  assert.deepEqual(merged[0].locator.selector, { type: "LineRange", start: 12, end: 30 })
  assert.equal(merged[0].content.split("\n")[0], "L12")
  assert.equal(merged[0].content.split("\n").at(-1), "L30")
})
