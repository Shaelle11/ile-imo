import { githubConnector } from "./github.js"

// A connector knows one system: how to fetch its content and how to link back into it.
//
//   id                                        matches sources.type and locator.provider
//   describeSource(sourceRef)               → { title, url }
//   fetchDocuments(sourceRef, { accessToken }) → { documents: [{ name, content, target, extractor? }] }
//   buildLink(locator, sourceUrl)           → URL that opens at the exact spot
//   label(locator)                          → short name of the item (file, video, doc title)
//
// Content splitting lives in ../extractors, so connectors stay small.
const CONNECTORS = new Map([[githubConnector.id, githubConnector]])

export function getConnector(id) {
  const connector = CONNECTORS.get(id)
  if (!connector) throw new Error(`Unknown connector: ${id}`)
  return connector
}

export function findConnector(id) {
  return CONNECTORS.get(id) || null
}
