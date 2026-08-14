import { useEffect, useState } from "react"
import { Link } from "react-router-dom"
import { supabase } from "../lib/supabaseClient"
import { useSession } from "../hooks/useSession"

const API = import.meta.env.VITE_API_URL || "http://localhost:3000"

export default function Settings() {
  const { session } = useSession()
  const [connected, setConnected] = useState(null)
  const [repos, setRepos] = useState(null)
  const [sources, setSources] = useState([])
  const [status, setStatus] = useState("")

  const authedFetch = async (path, options = {}) => {
    const { data } = await supabase.auth.getSession()
    const token = data.session?.access_token
    if (!token) throw new Error("Not signed in")

    const res = await fetch(`${API}${path}`, {
      ...options,
      headers: { ...options.headers, "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    })
    const body = await res.json().catch(() => ({}))
    if (!res.ok) throw new Error(body.error || `${res.status}`)
    return body
  }

  const loadSources = async () => {
    const { data } = await supabase
      .from("sources")
      .select("id, title, type, url, created_at")
      .order("created_at", { ascending: false })
    setSources(data || [])
  }

  useEffect(() => {
    if (!session) return
    authedFetch("/api/github/status")
      .then((s) => setConnected(s.connected))
      .catch(() => setConnected(false))
    loadSources()
  }, [session])

  const connect = async () => {
    try {
      const { url } = await authedFetch("/api/github/connect")
      window.location.href = url
    } catch (err) {
      setStatus(`Could not connect: ${err.message}`)
    }
  }

  const disconnect = async () => {
    try {
      setStatus("Disconnecting...")
      await authedFetch("/api/github/disconnect", { method: "DELETE" })
      setConnected(false)
      setRepos(null)
      setStatus("GitHub disconnected. Indexed material is still searchable.")
    } catch (err) {
      setStatus(`Could not disconnect: ${err.message}`)
    }
  }

  const loadRepos = async () => {
    try {
      setStatus("Loading repositories...")
      const data = await authedFetch("/api/github/repos")
      setRepos(Array.isArray(data) ? data : [])
      setStatus("")
    } catch (err) {
      setStatus(`Could not load repos: ${err.message}`)
    }
  }

  const ingest = async (fullName) => {
    try {
      setStatus(`Indexing ${fullName}. This can take a few minutes.`)
      const data = await authedFetch("/api/ingest/github", {
        method: "POST",
        body: JSON.stringify({ fullName }),
      })
      setStatus(
        data.quotaExhausted
          ? `Indexed ${data.chunks} chunks from ${data.files} files, then stopped early: embedding quota was exhausted. Try again later to index the rest.`
          : `Indexed ${data.chunks} chunks from ${data.files} files.`
      )
      loadSources()
    } catch (err) {
      setStatus(`Indexing failed: ${err.message}`)
    }
  }

  return (
    <main className="min-h-screen bg-paper px-6 py-10">
      <div className="max-w-2xl mx-auto">
        <header className="flex items-center justify-between mb-10">
          <Link to="/app" className="text-sm text-ink/50 hover:text-sage no-underline transition-colors">
            ← Back
          </Link>
          <button
            onClick={() => supabase.auth.signOut()}
            className="text-sm text-ink/50 hover:text-sage bg-transparent border-none cursor-pointer"
          >
            Sign out
          </button>
        </header>

        <h1 className="font-serif text-2xl text-ink mb-1">Settings</h1>
        <p className="text-sm text-ink/50 mb-10">{session?.user?.email}</p>

        <section className="mb-12">
          <h2 className="text-xs uppercase tracking-wider text-ink/40 mb-4">Connection</h2>

          {connected === null && <p className="text-sm text-ink/40">Checking...</p>}

          {connected === false && (
            <button
              onClick={connect}
              className="border border-ink/20 rounded-full px-5 py-2.5 text-sm text-ink bg-transparent cursor-pointer hover:border-sage hover:text-sage transition-colors"
            >
              Connect GitHub
            </button>
          )}

          {connected === true && (
            <div className="flex items-center justify-between border border-ink/10 rounded-lg px-4 py-3">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-sage" />
                <span className="text-sm text-ink">GitHub connected</span>
              </div>
              <button
                onClick={disconnect}
                className="text-xs text-ink/40 hover:text-red-700 bg-transparent border-none cursor-pointer"
              >
                Disconnect
              </button>
            </div>
          )}
        </section>

        {connected && (
          <section className="mb-12">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xs uppercase tracking-wider text-ink/40">Index a repository</h2>
              {!repos && (
                <button
                  onClick={loadRepos}
                  className="text-xs text-ink/60 hover:text-sage bg-transparent border-none cursor-pointer"
                >
                  Browse repos
                </button>
              )}
            </div>

            {repos && repos.length > 0 && (
              <ul className="list-none p-0 m-0 flex flex-col gap-2 max-h-72 overflow-y-auto">
                {repos.map((r) => (
                  <li key={r.id} className="flex items-center justify-between gap-4 border-b border-ink/5 pb-2">
                    <span className="text-sm text-ink truncate">{r.full_name}</span>
                    <button
                      onClick={() => ingest(r.full_name)}
                      className="text-xs text-ink/60 hover:text-sage bg-transparent border-none cursor-pointer shrink-0"
                    >
                      Index
                    </button>
                  </li>
                ))}
              </ul>
            )}

            {repos && repos.length === 0 && (
              <p className="text-sm text-ink/50">No repositories found.</p>
            )}
          </section>
        )}

        <section>
          <h2 className="text-xs uppercase tracking-wider text-ink/40 mb-4">Indexed material</h2>

          {sources.length === 0 ? (
            <p className="text-sm text-ink/50">Nothing indexed yet.</p>
          ) : (
            <ul className="list-none p-0 m-0 flex flex-col gap-3">
              {sources.map((s) => (
                <li key={s.id} className="flex items-center justify-between border-b border-ink/10 pb-3">
                  <div className="min-w-0">
                    <p className="text-sm text-ink truncate">{s.title}</p>
                    <p className="text-xs text-ink/40">
                      {new Date(s.created_at).toLocaleDateString()}
                    </p>
                  </div>
                  <span className="text-xs text-ink/40 font-mono shrink-0 ml-4">{s.type}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        {status && <p className="text-xs text-ink/60 mt-8">{status}</p>}
      </div>
    </main>
  )
}