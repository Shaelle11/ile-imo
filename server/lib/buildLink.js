import { findConnector } from "./connectors/index.js"
import { normalizeLocator, standardFragment, describeSelector } from "./locator.js"
import { excerpt } from "./citations.js"

// Rebuilds a deep link from stored position data. The model's output is never used here.
export function buildLink(sourceUrl, rawLocator) {
  const locator = normalizeLocator(rawLocator)
  if (!locator) return sourceUrl || null

  const connector = findConnector(locator.provider)
  if (connector) return connector.buildLink(locator, sourceUrl)

  // Unknown provider: fall back to web-standard fragments on the source URL.
  return sourceUrl ? `${sourceUrl}${standardFragment(locator.selector)}` : null
}

// Everything the client needs for one citation chip.
export function buildCitation(chunk, index) {
  const locator = normalizeLocator(chunk.locator)
  const connector = locator && findConnector(locator.provider)

  return {
    index,
    label: (connector && connector.label(locator)) || chunk.source_title,
    detail: (locator && describeSelector(locator.selector)) || chunk.source_title,
    href: buildLink(chunk.source_url, locator || chunk.locator),
    similarity: chunk.similarity != null ? Number(chunk.similarity.toFixed(3)) : null,
    source: chunk.source_title,
    provider: locator?.provider || null,
    kind: locator?.selector?.type || null,
    excerpt: chunk.content ? excerpt(chunk.content) : null,
  }
}
