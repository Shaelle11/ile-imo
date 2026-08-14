import { useState, useEffect } from "react"
import { useNavigate } from "react-router-dom"
import { supabase } from "../lib/supabaseClient"
import { useSession } from "../hooks/useSession"

const API = import.meta.env.VITE_API_URL || "http://localhost:3000"

export default function ConnectGithubButton() {
  const [repos, setRepos] = useState(null)
  const [status, setStatus] = useState("")
  const navigate = useNavigate()
  const { session } = useSession()

  const authedFetch = async (path, options = {}) => {
    const { data } = await supabase.auth.getSession()
    const token = data.session?.access_token
    if (!token) throw new Error("Not signed in")

    const res = await fetch(`${API}${path}`, {
      ...options,
      headers: {
        ...options.headers,
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
    })

    const body = await res.json().catch(() => ({}))
    if (!res.ok) throw new Error(body.error || `${res.status} ${res.statusText}`)
    return body
  }

  const connect = async () => {
    if (!session) {
      navigate("/login")
      return
    }
    try {
      setStatus("Redirecting to GitHub...")
      const { url } = await authedFetch("/api/github/connect")
      if (!url) throw new Error("No authorization URL returned")
      window.location.href = url
    } catch (err) {
      setStatus(`Could not connect: ${err.message}`)
    }
  }
  

  const loadRepos = async () => {
    try {
      setStatus("Loading your repos...")
      const data = await authedFetch("/api/github/repos")
      setRepos(Array.isArray(data) ? data : [])
      setStatus("")
    } catch (err) {
      setStatus(`Could not load repos: ${err.message}`)
    }
  }
const disconnect = async () => {
    try {
      setStatus("Disconnecting...")
      await authedFetch("/api/github/disconnect", { method: "DELETE" })
      setRepos(null)
      setStatus("GitHub disconnected.")
    } catch (err) {
      setStatus(`Could not disconnect: ${err.message}`)
    }
  }

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    if (params.get("error")) {
      setStatus(`GitHub returned an error: ${params.get("error")}`)
      return
    }
    if (params.get("connected") === "github" && session) {
      loadRepos()
    }
  }, [session])

  const ingest = async (fullName) => {
    try {
      setStatus(`Indexing ${fullName}. This can take a few minutes...`)
      const data = await authedFetch("/api/ingest/github", {
        method: "POST",
        body: JSON.stringify({ fullName }),
      })
      setStatus(`Indexed ${data.chunks} chunks from ${data.files} files.`)
    } catch (err) {
      setStatus(`Indexing failed: ${err.message}`)
    }
  }

  return (
    <div>
      {!repos && (
        <button
          onClick={connect}
          className="border border-ink/20 rounded-full px-5 py-2.5 text-sm text-ink bg-transparent cursor-pointer hover:border-sage hover:text-sage transition-colors"
        >
          Connect GitHub
        </button>
      )}

{repos && repos.length > 0 && (
        <>
          <ul className="list-none p-0 m-0 flex flex-col gap-2 max-h-64 overflow-y-auto">
            {repos.map((r) => (
              <li key={r.id} className="flex items-center justify-between gap-4">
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

          <button
            onClick={disconnect}
            className="text-xs text-ink/40 hover:text-red-700 bg-transparent border-none cursor-pointer mt-4 p-0"
          >
            Disconnect GitHub
          </button>
        </>
      )}
      
      {repos && repos.length === 0 && (
        <p className="text-sm text-ink/60">No repositories found on that account.</p>
      )}

      {repos && repos.length > 0 && (
        <ul className="list-none p-0 m-0 flex flex-col gap-2 max-h-64 overflow-y-auto">
          {repos.map((r) => (
            <li key={r.id} className="flex items-center justify-between gap-4">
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

      {status && <p className="text-xs text-ink/60 mt-3">{status}</p>}
    </div>
  )
}