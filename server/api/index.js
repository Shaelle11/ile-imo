import app from "../app.js"

// Vercel kills a function shortly after the response is sent unless work is
// registered with waitUntil (see routes/github.js's auto-index call) — this
// caps how long that extra time can run for.
export const config = {
  maxDuration: 60,
}

export default app
