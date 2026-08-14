import express from "express"
import { supabaseAdmin } from "../lib/supabaseAdmin.js"
import { requireAuth } from "../lib/requireAuth.js"
import { ingestGithubRepo } from "../lib/ingestGithubRepo.js"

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

    const result = await ingestGithubRepo({
      userId: req.user.id,
      accessToken: conn.access_token,
      owner,
      repo,
      fullName,
    })

    res.json({ ok: true, ...result })
  } catch (err) {
    console.error("Ingest failed:", err)
    res.status(500).json({ error: err.message })
  }
})

export default router
