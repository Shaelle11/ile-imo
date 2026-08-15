import { useState, useRef, useEffect } from "react"
import { motion } from "framer-motion"
import { Link } from "react-router-dom"
import { supabase } from "../lib/supabaseClient"
import CitationChip from "./CitationChip"

const API = import.meta.env.VITE_API_URL || "http://localhost:3000"

function SendIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 12h14M12 5l7 7-7 7" />
    </svg>
  )
}

export default function ChatPanel({ hasSources, githubConnected }) {
  const [question, setQuestion] = useState("")
  const [thread, setThread] = useState([])
  const [busy, setBusy] = useState(false)
  const endRef = useRef(null)

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [thread, busy])

  const ask = async (e) => {
    e.preventDefault()
    const q = question.trim()
    if (!q || busy) return

    setThread((t) => [...t, { role: "user", text: q }])
    setQuestion("")
    setBusy(true)

    try {
      const { data } = await supabase.auth.getSession()
      const res = await fetch(`${API}/api/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${data.session?.access_token}`,
        },
        body: JSON.stringify({ question: q }),
      })
      const body = await res.json()
      if (!res.ok) throw new Error(body.error || "Request failed")
      setThread((t) => [...t, { role: "assistant", text: body.answer, citations: body.citations }])
    } catch (err) {
      setThread((t) => [...t, { role: "assistant", text: `Something went wrong: ${err.message}`, citations: [] }])
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex flex-col h-full">
      <div className="flex-1 overflow-y-auto pb-6">
        {thread.length === 0 && (
          <div className="h-full flex flex-col items-center justify-center text-center px-6">
            <p className="font-serif text-2xl text-ink mb-2">
              {githubConnected === false
                ? "Connect a source to get started"
                : hasSources
                ? "What do you want to know?"
                : "Nothing indexed yet"}
            </p>
            <p className="text-sm text-ink/50 max-w-xs">
              {githubConnected === false ? (
                <>
                  Head to <Link to="/settings" className="text-sage underline">Settings</Link> and connect GitHub —
                  that's the first step.
                </>
              ) : hasSources ? (
                "Ask about anything in your indexed material. Answers link back to the exact source."
              ) : (
                "Index a repository in settings, then come back and ask it anything."
              )}
            </p>
          </div>
        )}

        <ol className="list-none p-0 m-0 flex flex-col gap-7">
          {thread.map((msg, i) => (
            <motion.li
              key={i}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className={msg.role === "user" ? "self-end max-w-[80%]" : "max-w-full"}
            >
              {msg.role === "user" ? (
                <p className="bg-ink text-page rounded-2xl rounded-br-sm px-4 py-2.5 text-sm">{msg.text}</p>
              ) : (
                <div>
                  <p className="text-[15px] text-ink leading-relaxed mb-3 whitespace-pre-wrap">{msg.text}</p>
                  {msg.citations?.length > 0 && (
                    <ul className="list-none p-0 m-0 flex flex-wrap gap-2">
                      {msg.citations.map((c) => (
                        <li key={c.index}>
                          <CitationChip label={`[${c.index}] ${c.label}`} detail={c.detail} href={c.href} />
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </motion.li>
          ))}

          {busy && (
            <li className="flex items-center gap-2 text-sm text-ink/40">
              <span className="w-1.5 h-1.5 rounded-full bg-sage animate-pulse" />
              Searching your material
            </li>
          )}
        </ol>

        <div ref={endRef} />
      </div>

      <form
        onSubmit={ask}
        className="flex items-center gap-2 border-2 border-sage rounded-full bg-white pl-5 pr-2 py-2 shrink-0"
      >
        <input
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder={hasSources ? "Ask anything..." : "Index something first"}
          disabled={busy || !hasSources}
          className="flex-1 bg-transparent outline-none text-sm text-ink placeholder:text-ink/40 min-w-0 disabled:cursor-not-allowed"
        />
        <button
          type="submit"
          disabled={busy || !question.trim()}
          aria-label="Send question"
          className="w-9 h-9 rounded-full bg-ink text-page flex items-center justify-center shrink-0 cursor-pointer border-none hover:bg-sage transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
        >
          <SendIcon />
        </button>
      </form>
    </div>
  )
}