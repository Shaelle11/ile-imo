import { useState } from "react"
import { motion } from "framer-motion"
import { supabase } from "../lib/supabaseClient"
import CitationChip from "./CitationChip"

const API = import.meta.env.VITE_API_URL || "http://localhost:3000"

export default function ChatPanel() {
  const [question, setQuestion] = useState("")
  const [thread, setThread] = useState([])
  const [busy, setBusy] = useState(false)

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
    <div>
      <ol className="list-none p-0 m-0 flex flex-col gap-6 mb-6">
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
                <p className="text-sm text-ink leading-relaxed mb-3 whitespace-pre-wrap">{msg.text}</p>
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

        {busy && <li className="text-sm text-ink/40">Searching your material...</li>}
      </ol>

      <form onSubmit={ask} className="flex items-center gap-3 border-2 border-sage rounded-full bg-white px-5 py-3">
        <input
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Ask anything about your indexed material..."
          disabled={busy}
          className="flex-1 bg-transparent outline-none text-sm text-ink placeholder:text-ink/50 min-w-0"
        />
        <button type="submit" disabled={busy} className="text-sm text-ink font-medium shrink-0 cursor-pointer bg-transparent border-none disabled:opacity-40">
          Ask
        </button>
      </form>
    </div>
  )
}