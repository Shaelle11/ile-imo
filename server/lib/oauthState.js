import crypto from "node:crypto"

// OAuth `state` must not be the raw user id: anyone who knows a user's id could
// complete the callback with their own code and attach their account to that user.
// Instead it is an HMAC-signed, short-lived token that only this server can mint.
const TTL_MS = 10 * 60 * 1000

function secret() {
  const s = process.env.OAUTH_STATE_SECRET
  if (s) return s
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) throw new Error("OAUTH_STATE_SECRET is not set")
  // Fallback keeps existing deployments working; set OAUTH_STATE_SECRET to a random value.
  return crypto.createHash("sha256").update(`oauth-state:${process.env.SUPABASE_SERVICE_ROLE_KEY}`).digest("hex")
}

const sign = (payload) => crypto.createHmac("sha256", secret()).update(payload).digest("base64url")

export function createState(userId, provider) {
  const payload = Buffer.from(
    JSON.stringify({ u: userId, p: provider, n: crypto.randomBytes(16).toString("hex"), e: Date.now() + TTL_MS })
  ).toString("base64url")
  return `${payload}.${sign(payload)}`
}

// Returns the user id the state was minted for, or null if it is forged, expired, or for another provider.
export function verifyState(state, provider) {
  if (typeof state !== "string") return null
  const [payload, sig] = state.split(".")
  if (!payload || !sig) return null

  const expected = Buffer.from(sign(payload))
  const given = Buffer.from(sig)
  if (expected.length !== given.length || !crypto.timingSafeEqual(expected, given)) return null

  try {
    const { u, p, e } = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"))
    if (p !== provider || typeof e !== "number" || Date.now() > e) return null
    return u
  } catch {
    return null
  }
}
