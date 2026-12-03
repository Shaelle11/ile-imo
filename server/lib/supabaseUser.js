import { createClient } from "@supabase/supabase-js"
import { supabaseAdmin } from "./supabaseAdmin.js"

let warned = false

// A client that acts as the signed-in user, so Postgres row-level security applies
// to every query made with it. Use it for anything that reads user content.
// The service-role client (supabaseAdmin) bypasses RLS and is for server-only writes.
export function supabaseForUser(accessToken) {
  const anonKey = process.env.SUPABASE_ANON_KEY
  if (!anonKey || !accessToken) {
    if (!warned) {
      console.warn("SUPABASE_ANON_KEY not set: user reads fall back to the service-role client and RLS is NOT enforced.")
      warned = true
    }
    return supabaseAdmin
  }

  return createClient(process.env.SUPABASE_URL, anonKey, {
    global: { headers: { Authorization: `Bearer ${accessToken}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  })
}
