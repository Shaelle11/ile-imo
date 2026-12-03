import { supabaseAdmin } from "./supabaseAdmin.js"
import { getConnector } from "./connectors/index.js"
import { extractorFor } from "./extractors/index.js"
import { embedDocuments } from "./embed.js"

const EMBED_BATCH = 50

async function deleteSource(sourceId) {
  await supabaseAdmin.from("chunks").delete().eq("source_id", sourceId)
  await supabaseAdmin.from("sources").delete().eq("id", sourceId)
}

const isQuotaError = (err) => /RESOURCE_EXHAUSTED|429|quota/i.test(err?.message || "")

// Indexes one item (a repo, a folder, a recording…) from any connector.
// Fetches first so a failed fetch leaves nothing behind, then writes a fresh
// source row and swaps out any previous index of the same item once it has content.
export async function ingestSource({ userId, provider, sourceRef, accessToken }) {
  const connector = getConnector(provider)
  const { title, url } = connector.describeSource(sourceRef)

  const { documents } = await connector.fetchDocuments(sourceRef, { accessToken })

  // Every segment from every document, so embedding can be batched across files.
  const segments = []
  for (const doc of documents) {
    const extractor = extractorFor(doc)
    if (!extractor) continue
    for (const segment of extractor.extract(doc)) {
      segments.push({ text: segment.text, locator: { provider, target: doc.target, selector: segment.selector } })
    }
  }

  const { data: previous } = await supabaseAdmin
    .from("sources")
    .select("id")
    .eq("user_id", userId)
    .eq("type", provider)
    .eq("title", title)

  const { data: source, error: srcErr } = await supabaseAdmin
    .from("sources")
    .insert({ user_id: userId, type: provider, title, url })
    .select()
    .single()
  if (srcErr) throw srcErr

  let chunkCount = 0
  let skippedCount = 0
  let quotaExhausted = false

  for (let i = 0; i < segments.length; i += EMBED_BATCH) {
    const batch = segments.slice(i, i + EMBED_BATCH)
    let vectors
    try {
      vectors = await embedDocuments(batch.map((s) => s.text))
    } catch (err) {
      if (isQuotaError(err)) {
        skippedCount += segments.length - i
        quotaExhausted = true
        break
      }
      skippedCount += batch.length
      console.error("Embedding failed:", err.message)
      continue
    }

    const rows = batch.map((s, j) => ({
      source_id: source.id,
      user_id: userId,
      content: s.text,
      embedding: vectors[j],
      locator: s.locator,
    }))
    const { error } = await supabaseAdmin.from("chunks").insert(rows)
    if (error) {
      console.error("Chunk insert failed:", error.message)
      skippedCount += rows.length
    } else {
      chunkCount += rows.length
    }
  }

  if (chunkCount === 0) {
    // Nothing usable was indexed: keep the previous index (if any) rather than replacing it with an empty one.
    await deleteSource(source.id)
  } else {
    for (const old of previous || []) await deleteSource(old.id)
  }

  return {
    source: chunkCount ? source.id : null,
    files: documents.length,
    chunks: chunkCount,
    skipped: skippedCount,
    quotaExhausted,
  }
}

export { deleteSource }
