import express from "express"
import { supabaseAdmin } from "../lib/supabaseAdmin.js"
import { requireAuth } from "../lib/requireAuth.js"
import { deleteSource } from "../lib/ingest.js"

const router = express.Router()

// Removes an indexed source and its chunks. Only the owner can remove it.
router.delete("/:id", requireAuth, async (req, res) => {
  try {
    const { data: source } = await supabaseAdmin
      .from("sources")
      .select("id")
      .eq("id", req.params.id)
      .eq("user_id", req.user.id)
      .maybeSingle()

    if (!source) return res.status(404).json({ error: "Source not found" })

    await deleteSource(source.id)
    res.json({ ok: true })
  } catch (err) {
    console.error("Remove source failed:", err)
    res.status(500).json({ error: err.message })
  }
})

export default router
