import express from "express"
import { supabaseAdmin } from "../lib/supabaseAdmin.js"
import { requireAuth } from "../lib/requireAuth.js"
import { loadGithubRepo } from "../lib/loaders/githubLoader.js"
import { chunkText } from "../lib/chunker.js"
import { embedText } from "../lib/embed.js"

const router = express.Router()

router.post("/github", requireAuth, async (req, res) => {
  const { fullName } = req.body
  const [owner, repo] = (fullName || "").split("/")
  if (!owner || !repo) return res.status(400).json({ error: "Invalid repo name" })

  try {
    const { data: conn } = await supabaseAdmin
      .from("connections")
      .select("access_token")
      .eq("user_id", req.user.id)
      .eq("provider", "github")
      .single()

    if (!conn) return res.status(400).json({ error: "GitHub not connected" })

    const { data: source, error: srcErr } = await supabaseAdmin
      .from("sources")
      .insert({
        user_id: req.user.id,
        type: "github",
        title: fullName,
        url: `https://github.com/${fullName}`,
      })
      .select()
      .single()

    if (srcErr) throw srcErr

    const documents = await loadGithubRepo(conn.access_token, owner, repo)
    let chunkCount = 0

    for (const doc of documents) {
      for (const chunk of chunkText(doc.content)) {
        const embedding = await embedText(chunk.text)
        const { error } = await supabaseAdmin.from("chunks").insert({
          source_id: source.id,
          user_id: req.user.id,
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
      }
    }

    res.json({ ok: true, source: source.id, files: documents.length, chunks: chunkCount })
  } catch (err) {
    console.error("Ingest failed:", err)
    res.status(500).json({ error: err.message })
  }
})

export default router