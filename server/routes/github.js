import express from "express"
import { supabaseAdmin } from "../lib/supabaseAdmin.js"
import { requireAuth } from "../lib/requireAuth.js"
import { autoIndexRecentRepos } from "../lib/autoIndexRecentRepos.js"
import { waitUntil } from "@vercel/functions"
import { createState, verifyState } from "../lib/oauthState.js"

const router = express.Router()
const CLIENT_URL = process.env.CLIENT_URL?.replace(/\/+$/, "")

// Step 1: hand the user off to GitHub, carrying their Supabase user id in `state`
router.get("/connect", requireAuth, (req, res) => {
  const params = new URLSearchParams({
    client_id: process.env.GITHUB_CLIENT_ID,
    redirect_uri: process.env.GITHUB_CALLBACK_URL,
    scope: "repo read:user",
    state: createState(req.user.id, "github"),
  })
  res.json({ url: `https://github.com/login/oauth/authorize?${params}` })
})

// Step 2: GitHub sends the user back here with a temporary code
router.get("/callback", async (req, res) => {
  const { code, state } = req.query

  if (!code || !state) {
    return res.redirect(`${CLIENT_URL}/get-started?error=missing_code`)
  }

  const userId = verifyState(state, "github")
  if (!userId) {
    return res.redirect(`${CLIENT_URL}/get-started?error=invalid_state`)
  }

  try {
    const tokenRes = await fetch("https://github.com/login/oauth/access_token", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        client_id: process.env.GITHUB_CLIENT_ID,
        client_secret: process.env.GITHUB_CLIENT_SECRET,
        code,
        redirect_uri: process.env.GITHUB_CALLBACK_URL,
      }),
    })

    const data = await tokenRes.json()
    if (data.error || !data.access_token) {
      throw new Error(data.error_description || "No access token returned")
    }

    const { error } = await supabaseAdmin.from("connections").upsert(
      {
        user_id: userId,
        provider: "github",
        access_token: data.access_token,
        connected_at: new Date().toISOString(),
      },
      { onConflict: "user_id,provider" }
    )

    if (error) throw error

    waitUntil(
      autoIndexRecentRepos(userId, data.access_token).catch((err) =>
        console.error("Auto-index failed:", err)
      )
    )

    res.redirect(`${CLIENT_URL}/settings?connected=github`)
  } catch (err) {
    console.error("GitHub OAuth failed:", err.message)
    res.redirect(`${CLIENT_URL}/get-started?error=github_connect_failed`)
  }
})

// Status check so the frontend knows whether to show "Connect" or the connected UI
router.get("/status", requireAuth, async (req, res) => {
  const { data } = await supabaseAdmin
    .from("connections")
    .select("connected_at")
    .eq("user_id", req.user.id)
    .eq("provider", "github")
    .maybeSingle()

  res.json({ connected: !!data, connectedAt: data?.connected_at || null })
})

// Step 3: list the user's repos so they can pick one to ingest
router.get("/repos", requireAuth, async (req, res) => {
  const { data: conn } = await supabaseAdmin
    .from("connections")
    .select("access_token")
    .eq("user_id", req.user.id)
    .eq("provider", "github")
    .maybeSingle()

  if (!conn) return res.status(404).json({ error: "GitHub not connected" })

  const ghRes = await fetch("https://api.github.com/user/repos?per_page=100&sort=updated", {
    headers: { Authorization: `Bearer ${conn.access_token}` },
  })

  const repos = await ghRes.json()
  if (!Array.isArray(repos)) {
    // Usually a revoked GitHub token. Not 401: that would read as the app session expiring.
    return res.status(502).json({ error: `GitHub: ${repos?.message || "could not list repositories"}` })
  }
  res.json(repos.map((r) => ({ id: r.id, full_name: r.full_name, private: r.private })))
})

router.delete("/disconnect", requireAuth, async (req, res) => {
  try {
    const { error } = await supabaseAdmin
      .from("connections")
      .delete()
      .eq("user_id", req.user.id)
      .eq("provider", "github")

    if (error) throw error
    res.json({ ok: true })
  } catch (err) {
    console.error("Disconnect failed:", err)
    res.status(500).json({ error: err.message })
  }
})

export default router