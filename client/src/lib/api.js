import { supabase } from "./supabaseClient"

export const API = (import.meta.env.VITE_API_URL || "http://localhost:3000").replace(/\/+$/, "")

// Calls the server as the signed-in user. Throws with the server's error message.
export async function apiFetch(path, options = {}) {
  const { data } = await supabase.auth.getSession()
  const token = data.session?.access_token
  if (!token) throw new Error("Not signed in")

  const res = await fetch(`${API}${path}`, {
    ...options,
    headers: { ...options.headers, "Content-Type": "application/json", Authorization: `Bearer ${token}` },
  })
  const body = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(body.error || `Request failed (${res.status})`)
  return body
}
