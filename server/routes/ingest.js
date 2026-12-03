import express from "express"
import { supabaseAdmin } from "../lib/supabaseAdmin.js"
import { requireAuth } from "../lib/requireAuth.js"
import { ingestSource } from "../lib/ingest.js"

const router = express.Router()

router.post("/github", requireAuth, async (req, res) => {
  const { fullName, ref } = req.body
  const [owner, repo, extra] = (fullName || "").split("/")
  if (!owner || !repo || extra) return res.status(400).json({ error: "Invalid repo name" })

  try {
    const { data: conn } = await supabaseAdmin
      .from("connections")
      .select("access_token")
      .eq("user_id", req.user.id)
      .eq("provider", "github")
      .maybeSingle()

    if (!conn) return res.status(400).json({ error: "GitHub not connected" })

    const result = await ingestSource({
      userId: req.user.id,
      provider: "github",
      sourceRef: { owner, repo, ref },
      accessToken: conn.access_token,
    })

    res.json({ ok: true, ...result })
  } catch (err) {
    console.error("Ingest failed:", err)
    res.status(500).json({ error: err.message })
  }
})

export default router
