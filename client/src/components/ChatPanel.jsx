import { useState, useRef, useEffect } from "react"
import { motion } from "framer-motion"
import { Link } from "react-router-dom"
import { apiFetch } from "../lib/api"
import Answer from "./Answer"

const HISTORY_TURNS = 6

function SendIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 12h14M12 5l7 7-7 7" />
    </svg>
  )
}

const storageKey = (userId) => `ile-imo:thread:${userId}`

function loadThread(userId) {
  if (!userId) return []
  try {
    return JSON.parse(localStorage.getItem(storageKey(userId))) || []
  } catch {
    return []
  }
}

function CopyButton({ text }) {
  const [copied, setCopied] = useState(false)
  return (
    <button
      type="button"
      onClick={() => {
        navigator.clipboard?.writeText(text).then(() => {
          setCopied(true)
          setTimeout(() => setCopied(false), 1500)
        })
      }}
      className="text-xs text-ink/40 hover:text-ink bg-transparent border-none cursor-pointer p-0"
    >
      {copied ? "Copied" : "Copy"}
    </button>
  )
}

export default function ChatPanel({ userId, hasSources, githubConnected, suggestions = [] }) {
  const [question, setQuestion] = useState("")
  const [thread, setThread] = useState(() => loadThread(userId))
  const [busy, setBusy] = useState(false)
  const endRef = useRef(null)
  const inputRef = useRef(null)

  // The parent keys this component by userId, so the thread is loaded once per user above.
  useEffect(() => {
    if (userId) localStorage.setItem(storageKey(userId), JSON.stringify(thread.slice(-40)))
  }, [thread, userId])

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [thread, busy])

  // Grow the box with its content, up to a limit.
  useEffect(() => {
    const el = inputRef.current
    if (!el) return
    el.style.height = "auto"
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`
  }, [question])

  const send = async (q, priorThread) => {
    const history = priorThread
      .filter((m) => !m.error)
      .slice(-HISTORY_TURNS)
      .map((m) => ({ role: m.role, text: m.text }))

    setThread([...priorThread, { role: "user", text: q }])
    setBusy(true)
    try {
      const body = await apiFetch("/api/chat", {
        method: "POST",
        body: JSON.stringify({ question: q, history }),
      })
      setThread((t) => [...t, { role: "assistant", text: body.answer, citations: body.citations || [] }])
    } catch (err) {
      setThread((t) => [...t, { role: "assistant", error: true, text: err.message, retry: q }])
    } finally {
      setBusy(false)
      inputRef.current?.focus()
    }
  }

  const ask = (e) => {
    e?.preventDefault()
    const q = question.trim()
    if (!q || busy || !hasSources) return
    setQuestion("")
    send(q, thread)
  }

  const retry = (index) => {
    const msg = thread[index]
    // Drop the failed reply and the question it answered, then ask again.
    send(msg.retry, thread.slice(0, index - 1))
  }

  const onKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) ask(e)
  }

  const empty = thread.length === 0

  return (
    <div className="flex flex-col h-full">
      {!empty && (
        <div className="flex justify-end shrink-0 pb-2">
          <button
            type="button"
            onClick={() => setThread([])}
            disabled={busy}
            className="text-xs text-ink/45 hover:text-sage bg-transparent border-none cursor-pointer disabled:opacity-40"
          >
            New conversation
          </button>
        </div>
      )}

      <div className="flex-1 overflow-y-auto pb-6">
        {empty && (
          <div className="h-full flex flex-col items-center justify-center text-center px-6">
            <p className="font-serif text-2xl text-ink mb-2">
              {githubConnected === false && !hasSources
                ? "Connect a source to get started"
                : hasSources
                ? "What do you want to know?"
                : "Nothing indexed yet"}
            </p>
            <p className="text-sm text-ink/50 max-w-sm">
              {githubConnected === false && !hasSources ? (
                <>
                  Head to <Link to="/settings" className="text-sage underline">Settings</Link> and connect GitHub —
                  that's the first step.
                </>
              ) : hasSources ? (
                "Answers come only from your indexed material, and every claim links to the exact spot it came from."
              ) : (
                <>
                  <Link to="/settings" className="text-sage underline">Index a repository</Link>, then come back and
                  ask it anything.
                </>
              )}
            </p>

            {hasSources && suggestions.length > 0 && (
              <div className="flex flex-wrap justify-center gap-2 mt-6 max-w-md">
                {suggestions.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => send(s, thread)}
                    className="text-xs text-ink/70 border border-ink/15 rounded-full px-3 py-1.5 bg-transparent cursor-pointer hover:border-sage hover:text-ink transition-colors"
                  >
                    {s}
                  </button>
                ))}
              </div>
            )}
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
                <p className="bg-ink text-page rounded-2xl rounded-br-sm px-4 py-2.5 text-sm whitespace-pre-wrap m-0">{msg.text}</p>
              ) : msg.error ? (
                <div className="border border-red-800/20 bg-red-50 rounded-lg px-4 py-3 text-sm text-red-900">
                  <p className="m-0 mb-2">Something went wrong: {msg.text}</p>
                  {msg.retry && i === thread.length - 1 && (
                    <button
                      type="button"
                      onClick={() => retry(i)}
                      disabled={busy}
                      className="text-xs text-red-900 underline bg-transparent border-none cursor-pointer p-0"
                    >
                      Try again
                    </button>
                  )}
                </div>
              ) : (
                <div>
                  <Answer text={msg.text} citations={msg.citations} />
                  <div className="mt-2">
                    <CopyButton text={msg.text} />
                  </div>
                </div>
              )}
            </motion.li>
          ))}

          {busy && (
            <li className="flex items-center gap-2 text-sm text-ink/40">
              <span className="w-1.5 h-1.5 rounded-full bg-sage animate-pulse" />
              Searching your material…
            </li>
          )}
        </ol>

        <div ref={endRef} />
      </div>

      <form
        onSubmit={ask}
        className="flex items-end gap-2 border-2 border-sage rounded-3xl bg-white pl-5 pr-2 py-2 shrink-0"
      >
        <textarea
          ref={inputRef}
          rows={1}
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder={hasSources ? "Ask anything… (Shift+Enter for a new line)" : "Index something first"}
          disabled={!hasSources}
          aria-label="Your question"
          className="flex-1 bg-transparent outline-none resize-none text-sm text-ink placeholder:text-ink/40 min-w-0 py-2 leading-5 disabled:cursor-not-allowed"
        />
        <button
          type="submit"
          disabled={busy || !question.trim() || !hasSources}
          aria-label="Send question"
          className="w-9 h-9 rounded-full bg-ink text-page flex items-center justify-center shrink-0 cursor-pointer border-none hover:bg-sage transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
        >
          <SendIcon />
        </button>
      </form>
    </div>
  )
}
