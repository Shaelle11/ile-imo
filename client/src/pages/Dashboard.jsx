import { useEffect, useState } from "react"
import { Link } from "react-router-dom"
import { supabase } from "../lib/supabaseClient"
import { apiFetch } from "../lib/api"
import { useSession } from "../hooks/useSession"
import ChatPanel from "../components/ChatPanel"

function SettingsIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.6a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
    </svg>
  )
}

function suggestionsFor(sources) {
  const latest = sources[0]?.title
  return [
    latest && `Give me an overview of ${latest}`,
    "How is authentication handled?",
    "Where are the main entry points?",
  ].filter(Boolean)
}

export default function Dashboard() {
  const { session } = useSession()
  const [sources, setSources] = useState(null)
  const [githubConnected, setGithubConnected] = useState(null)

  useEffect(() => {
    if (!session) return
    supabase
      .from("sources")
      .select("id, title")
      .order("created_at", { ascending: false })
      .then(({ data }) => setSources(data || []))

    apiFetch("/api/github/status")
      .then((body) => setGithubConnected(body.connected))
      .catch(() => setGithubConnected(false))
  }, [session])

  const userId = session?.user?.id

  return (
    <div className="h-screen bg-paper flex flex-col">
      <header className="shrink-0 border-b border-ink/10 px-6 py-4">
        <div className="max-w-3xl mx-auto flex items-center justify-between">
          <span className="font-serif text-lg text-ink">Ilé-ìmọ̀</span>

          <div className="flex items-center gap-4">
            {sources && (
              <Link to="/settings" className="text-xs text-ink/40 hover:text-sage no-underline transition-colors">
                {sources.length} {sources.length === 1 ? "source" : "sources"} indexed
              </Link>
            )}
            <Link to="/settings" aria-label="Settings" className="text-ink/50 hover:text-sage transition-colors">
              <SettingsIcon />
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 overflow-hidden px-6 py-6">
        <div className="max-w-3xl mx-auto h-full">
          {userId && (
            <ChatPanel
              key={userId}
              userId={userId}
              hasSources={(sources?.length ?? 0) > 0}
              githubConnected={githubConnected}
              suggestions={suggestionsFor(sources || [])}
            />
          )}
        </div>
      </main>
    </div>
  )
}
