import { useEffect, useState } from "react"
import { supabase } from "../lib/supabaseClient"
import { useSession } from "../hooks/useSession"
import ConnectGithubButton from "../components/ConnectGithubButton"
import ChatPanel from "../components/ChatPanel"

export default function Dashboard() {
  const { session } = useSession()
  const [sources, setSources] = useState([])

  useEffect(() => {
    if (!session) return
    supabase
      .from("sources")
      .select("id, title, type, created_at")
      .order("created_at", { ascending: false })
      .then(({ data }) => setSources(data || []))
  }, [session])

  return (
    <main className="min-h-screen bg-white px-6 py-12">
      <div className="max-w-2xl mx-auto">
        <header className="flex items-start justify-between mb-10">
          <div>
            <h1 className="font-serif text-2xl text-ink mb-1">Your sources</h1>
            <p className="text-sm text-ink/50">{session?.user?.email}</p>
          </div>
          <button
            onClick={() => supabase.auth.signOut()}
            className="text-sm text-ink/50 hover:text-sage bg-transparent border-none cursor-pointer"
          >
            Sign out
          </button>
        </header>

        <section className="mb-10">
          <h2 className="text-xs uppercase tracking-wider text-ink/40 mb-4">Connect a source</h2>
          <ConnectGithubButton />
        </section>
   {sources.length > 0 && (
          <section className="mb-12">
            <h2 className="text-xs uppercase tracking-wider text-ink/40 mb-4">Ask</h2>
            <ChatPanel />
          </section>
        )}
        {sources.length > 0 && (
          <section>
            <h2 className="text-xs uppercase tracking-wider text-ink/40 mb-4">Indexed</h2>
            <ul className="list-none p-0 m-0 flex flex-col gap-3">
              {sources.map((s) => (
                <li key={s.id} className="flex justify-between items-center border-b border-ink/10 pb-3">
                  <span className="text-sm text-ink">{s.title}</span>
                  <span className="text-xs text-ink/40 font-mono">{s.type}</span>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </main>
  )
}