import { supabaseAdmin } from "./supabaseAdmin.js"

export async function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization || ""
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : ""

  if (!token) return res.status(401).json({ error: "Missing token" })

  const { data, error } = await supabaseAdmin.auth.getUser(token)
  if (error || !data.user) {
    return res.status(401).json({ error: "Invalid token" })
  }
  req.user = data.user
  req.accessToken = token
  next()
}
