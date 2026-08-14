import { supabaseAdmin } from "./supabaseAdmin.js"
import { loadGithubRepo } from "./loaders/githubLoader.js"
import { chunkText } from "./chunker.js"
import { embedText } from "./embed.js"

export async function ingestGithubRepo({ userId, accessToken, owner, repo, fullName }) {
  const { data: source, error: srcErr } = await supabaseAdmin
    .from("sources")
    .insert({
      user_id: userId,
      type: "github",
      title: fullName,
      url: `https://github.com/${fullName}`,
    })
    .select()
    .single()

  if (srcErr) throw srcErr

  const documents = await loadGithubRepo(accessToken, owner, repo)
  let chunkCount = 0
  let skippedCount = 0
  let quotaExhausted = false

  outer: for (const doc of documents) {
    for (const chunk of chunkText(doc.content)) {
      let embedding
      try {
        embedding = await embedText(chunk.text)
      } catch (err) {
        skippedCount++
        if (err.message?.includes("RESOURCE_EXHAUSTED")) {
          quotaExhausted = true
          break outer
        }
        continue
      }

      const { error } = await supabaseAdmin.from("chunks").insert({
        source_id: source.id,
        user_id: userId,
        content: chunk.text,
        embedding,
        locator: {
          file_path: doc.filePath,
          branch: doc.branch,
          start_line: chunk.startLine,
          end_line: chunk.endLine,
        },
      })
      if (!error) chunkCount++
      else skippedCount++
    }
  }

  return {
    source: source.id,
    files: documents.length,
    chunks: chunkCount,
    skipped: skippedCount,
    quotaExhausted,
  }
}
