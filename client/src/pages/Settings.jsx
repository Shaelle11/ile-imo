import { useEffect, useMemo, useState } from "react"
import { Link, useSearchParams } from "react-router-dom"
import { supabase } from "../lib/supabaseClient"
import { apiFetch } from "../lib/api"
import { useSession } from "../hooks/useSession"

function Spinner() {
  return <span className="inline-block w-3 h-3 rounded-full border-2 border-sage border-t-transparent animate-spin align-middle" />
}

function Notice({ notice, onClose }) {
  if (!notice) return null
  const tone = {
    error: "border-red-800/20 bg-red-50 text-red-900",
    success: "border-sage/40 bg-sage/10 text-ink",
    info: "border-ink/10 bg-page text-ink/70",
  }[notice.tone || "info"]
  return (
    <div role="status" className={`flex items-start justify-between gap-4 border rounded-lg px-4 py-3 text-sm mb-8 ${tone}`}>
      <span>{notice.text}</span>
      <button onClick={onClose} aria-label="Dismiss" className="bg-transparent border-none cursor-pointer text-current opacity-50 hover:opacity-100">
        ✕
      </button>
    </div>
  )
}

const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`

function indexedMessage(name, data) {
  const base = `Indexed ${name}: ${plural(data.chunks, "passage")} from ${plural(data.files, "file")}.`
  return data.quotaExhausted
    ? { tone: "info", text: `${base} Stopped early because the embedding quota ran out — re-index later to pick up the rest.` }
    : { tone: "success", text: base }
}

export default function Settings() {
  const { session } = useSession()
  const [params, setParams] = useSearchParams()
  const [connected, setConnected] = useState(null)
  const [repos, setRepos] = useState(null)
  const [repoFilter, setRepoFilter] = useState("")
  const [sources, setSources] = useState(null)
  const [working, setWorking] = useState(null) // { id, action }
  // Coming back from GitHub's OAuth page.
  const [notice, setNotice] = useState(() =>
    params.get("connected") === "github"
      ? { tone: "success", text: "GitHub connected. Your most recently updated repositories are being indexed in the background — they'll appear below in a minute or two." }
      : null
  )

  // Returns { sources, error } without touching state, so effects and handlers can share it.
  const fetchSources = async () => {
    const query = (fields) => supabase.from("sources").select(fields).order("created_at", { ascending: false })
    let { data, error } = await query("id, title, type, url, created_at, chunks(count)")
    // Passage counts need a sources→chunks foreign key; still list sources without one.
    if (error) ({ data, error } = await query("id, title, type, url, created_at"))
    return { sources: data || [], error }
  }

  const applySources = ({ sources, error }) => {
    if (error) setNotice({ tone: "error", text: `Could not load sources: ${error.message}` })
    setSources(sources)
  }

  const loadSources = () => fetchSources().then(applySources)

  const loadRepos = async () => {
    try {
      setRepos(await apiFetch("/api/github/repos"))
    } catch (err) {
      setNotice({ tone: "error", text: `Could not load repositories: ${err.message}` })
    }
  }

  useEffect(() => {
    if (!session) return
    apiFetch("/api/github/status")
      .then((s) => {
        setConnected(s.connected)
        if (s.connected) loadRepos()
      })
      .catch(() => setConnected(false))
    fetchSources().then(applySources)
  }, [session])

  // Captured once: clearing the URL parameter below must not cancel the timer.
  const [justConnected] = useState(() => params.get("connected") === "github")
  useEffect(() => {
    if (!justConnected) return
    setParams({}, { replace: true })
    // Background indexing started by the OAuth callback; pick up its results.
    const t = setTimeout(() => fetchSources().then(applySources), 45000)
    return () => clearTimeout(t)
  }, [justConnected, setParams])

  const indexed = useMemo(() => new Set((sources || []).filter((s) => s.type === "github").map((s) => s.title)), [sources])

  const visibleRepos = useMemo(() => {
    const f = repoFilter.trim().toLowerCase()
    return (repos || []).filter((r) => !f || r.full_name.toLowerCase().includes(f))
  }, [repos, repoFilter])

  const connect = async () => {
    try {
      const { url } = await apiFetch("/api/github/connect")
      window.location.href = url
    } catch (err) {
      setNotice({ tone: "error", text: `Could not connect: ${err.message}` })
    }
  }

  const disconnect = async () => {
    if (!confirm("Disconnect GitHub? Indexed material stays searchable until you remove it.")) return
    try {
      await apiFetch("/api/github/disconnect", { method: "DELETE" })
      setConnected(false)
      setRepos(null)
      setNotice({ tone: "info", text: "GitHub disconnected. Indexed material is still searchable." })
    } catch (err) {
      setNotice({ tone: "error", text: `Could not disconnect: ${err.message}` })
    }
  }

  const ingest = async (fullName, id = fullName) => {
    setWorking({ id, action: "index" })
    setNotice(null)
    try {
      const data = await apiFetch("/api/ingest/github", { method: "POST", body: JSON.stringify({ fullName }) })
      setNotice(indexedMessage(fullName, data))
      await loadSources()
    } catch (err) {
      setNotice({ tone: "error", text: `Indexing ${fullName} failed: ${err.message}` })
    } finally {
      setWorking(null)
    }
  }

  const remove = async (source) => {
    if (!confirm(`Remove ${source.title} from your index? You can index it again later.`)) return
    setWorking({ id: source.id, action: "remove" })
    try {
      await apiFetch(`/api/sources/${source.id}`, { method: "DELETE" })
      setSources((list) => list.filter((s) => s.id !== source.id))
      setNotice({ tone: "info", text: `Removed ${source.title}.` })
    } catch (err) {
      setNotice({ tone: "error", text: `Could not remove ${source.title}: ${err.message}` })
    } finally {
      setWorking(null)
    }
  }

  const busy = working !== null

  return (
    <main className="min-h-screen bg-paper px-6 py-10">
      <div className="max-w-2xl mx-auto">
        <header className="flex items-center justify-between mb-10">
          <Link to="/app" className="text-sm text-ink/50 hover:text-sage no-underline transition-colors">
            ← Back to questions
          </Link>
          <button
            onClick={() => supabase.auth.signOut()}
            className="text-sm text-ink/50 hover:text-sage bg-transparent border-none cursor-pointer"
          >
            Sign out
          </button>
        </header>

        <h1 className="font-serif text-2xl text-ink mb-1">Settings</h1>
        <p className="text-sm text-ink/50 mb-8">{session?.user?.email}</p>

        <Notice notice={notice} onClose={() => setNotice(null)} />

        {/* ---- Connections ---- */}
        <section className="mb-12">
          <h2 className="text-xs uppercase tracking-wider text-ink/40 mb-4">Connections</h2>

          <div className="flex items-center justify-between border border-ink/10 rounded-lg px-4 py-3 bg-page/50">
            <div className="flex items-center gap-3">
              <span className={`w-2 h-2 rounded-full ${connected ? "bg-sage" : "bg-ink/20"}`} />
              <div>
                <p className="text-sm text-ink m-0">GitHub</p>
                <p className="text-xs text-ink/45 m-0">Code, READMEs and docs, linked to exact lines</p>
              </div>
            </div>
            {connected === null ? (
              <Spinner />
            ) : connected ? (
              <button onClick={disconnect} className="text-xs text-ink/40 hover:text-red-700 bg-transparent border-none cursor-pointer">
                Disconnect
              </button>
            ) : (
              <button
                onClick={connect}
                className="border border-ink/20 rounded-full px-4 py-1.5 text-xs text-ink bg-transparent cursor-pointer hover:border-sage hover:text-sage transition-colors"
              >
                Connect
              </button>
            )}
          </div>

          <p className="text-xs text-ink/40 mt-3">Google Drive, recordings and more are coming next.</p>
        </section>

        {/* ---- Repositories ---- */}
        {connected && (
          <section className="mb-12">
            <div className="flex items-center justify-between gap-4 mb-4">
              <h2 className="text-xs uppercase tracking-wider text-ink/40 m-0">Repositories</h2>
              {repos && repos.length > 8 && (
                <input
                  value={repoFilter}
                  onChange={(e) => setRepoFilter(e.target.value)}
                  placeholder="Filter…"
                  aria-label="Filter repositories"
                  className="border border-ink/15 rounded-full px-3 py-1 text-xs bg-white outline-none focus:border-sage w-40"
                />
              )}
            </div>

            {!repos && (
              <p className="text-sm text-ink/40">
                <Spinner /> Loading repositories…
              </p>
            )}

            {repos && repos.length === 0 && <p className="text-sm text-ink/50">No repositories found.</p>}

            {repos && repos.length > 0 && (
              <ul className="list-none p-0 m-0 flex flex-col max-h-80 overflow-y-auto border border-ink/10 rounded-lg bg-page/50">
                {visibleRepos.map((r) => {
                  const isIndexed = indexed.has(r.full_name)
                  const isWorking = working?.id === r.full_name
                  return (
                    <li key={r.id} className="flex items-center justify-between gap-4 px-4 py-2.5 border-b border-ink/5 last:border-b-0">
                      <div className="min-w-0 flex items-center gap-2">
                        <span className="text-sm text-ink truncate">{r.full_name}</span>
                        {r.private && <span className="text-[10px] text-ink/40 border border-ink/15 rounded px-1">private</span>}
                        {isIndexed && <span className="text-[10px] text-sage">● indexed</span>}
                      </div>
                      {isWorking ? (
                        <span className="text-xs text-ink/50 shrink-0">
                          <Spinner /> Indexing…
                        </span>
                      ) : (
                        <button
                          onClick={() => ingest(r.full_name)}
                          disabled={busy}
                          className="text-xs text-ink/60 hover:text-sage bg-transparent border-none cursor-pointer shrink-0 disabled:opacity-30 disabled:cursor-not-allowed"
                        >
                          {isIndexed ? "Re-index" : "Index"}
                        </button>
                      )}
                    </li>
                  )
                })}
                {visibleRepos.length === 0 && <li className="px-4 py-3 text-sm text-ink/40">No matches.</li>}
              </ul>
            )}
            {working?.action === "index" && (
              <p className="text-xs text-ink/45 mt-3">Indexing usually takes under a minute. Keep this tab open.</p>
            )}
          </section>
        )}

        {/* ---- Indexed material ---- */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xs uppercase tracking-wider text-ink/40 m-0">Indexed material</h2>
            <button onClick={loadSources} className="text-xs text-ink/40 hover:text-sage bg-transparent border-none cursor-pointer">
              Refresh
            </button>
          </div>

          {sources === null ? (
            <p className="text-sm text-ink/40">
              <Spinner /> Loading…
            </p>
          ) : sources.length === 0 ? (
            <p className="text-sm text-ink/50">Nothing indexed yet. Connect a source above and pick something to index.</p>
          ) : (
            <ul className="list-none p-0 m-0 flex flex-col gap-2">
              {sources.map((s) => {
                const count = s.chunks?.[0]?.count
                const isWorking = working?.id === s.id || working?.id === s.title
                return (
                  <li key={s.id} className="flex items-center justify-between gap-4 border border-ink/10 rounded-lg px-4 py-3 bg-page/50">
                    <div className="min-w-0">
                      <p className="text-sm text-ink truncate m-0">
                        {s.url ? (
                          <a href={s.url} target="_blank" rel="noopener noreferrer" className="text-ink no-underline hover:text-sage">
                            {s.title}
                          </a>
                        ) : (
                          s.title
                        )}
                      </p>
                      <p className="text-xs text-ink/40 m-0">
                        <span className="font-mono">{s.type}</span>
                        {count != null && <> · {plural(count, "passage")}</>} · indexed {new Date(s.created_at).toLocaleDateString()}
                      </p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      {isWorking ? (
                        <span className="text-xs text-ink/50">
                          <Spinner /> {working.action === "remove" ? "Removing…" : "Indexing…"}
                        </span>
                      ) : (
                        <>
                          {s.type === "github" && connected && (
                            <button
                              onClick={() => ingest(s.title, s.id)}
                              disabled={busy}
                              className="text-xs text-ink/50 hover:text-sage bg-transparent border-none cursor-pointer disabled:opacity-30"
                            >
                              Re-index
                            </button>
                          )}
                          <button
                            onClick={() => remove(s)}
                            disabled={busy}
                            className="text-xs text-ink/40 hover:text-red-700 bg-transparent border-none cursor-pointer disabled:opacity-30"
                          >
                            Remove
                          </button>
                        </>
                      )}
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </section>
      </div>
    </main>
  )
}
