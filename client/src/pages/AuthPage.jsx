import { useState } from "react"
import { motion } from "framer-motion"
import { useNavigate } from "react-router-dom"
import { supabase } from "../lib/supabaseClient"

const DEV = import.meta.env.DEV

export default function AuthPage() {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [status, setStatus] = useState("idle")
  const [message, setMessage] = useState("")
  const navigate = useNavigate()

  const handleMagicLink = async (e) => {
    e.preventDefault()
    if (status === "sending") return
    setStatus("sending")
    setMessage("")

    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: `${window.location.origin}/app` },
    })

    if (error) {
      setStatus("error")
      setMessage(
        error.message.includes("rate limit")
          ? "Too many requests. Please wait a few minutes and try again."
          : error.message
      )
    } else {
      setStatus("sent")
      setMessage("Check your email for a login link.")
    }
  }

  const handlePassword = async (e) => {
    e.preventDefault()
    setStatus("sending")
    setMessage("")

    const { error } = await supabase.auth.signInWithPassword({ email, password })

    if (error) {
      setStatus("error")
      setMessage(error.message)
    } else {
      navigate("/app")
    }
  }

  return (
    <main className="min-h-screen bg-paper flex items-center justify-center px-6">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="w-full max-w-sm"
      >
        <h1 className="font-serif text-3xl text-ink mb-2">Sign in to Ilé-ìmọ</h1>
        <p className="text-sm text-ink/60 mb-8 leading-relaxed">
          We'll email you a link. No password to remember.
        </p>

        <form onSubmit={handleMagicLink} className="flex flex-col gap-3">
          <label htmlFor="email" className="sr-only">Email address</label>
          <input
            id="email"
            type="email"
            required
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={status === "sending"}
            className="border border-ink/20 rounded-full px-5 py-3 text-sm text-ink bg-white outline-none focus:border-sage transition-colors disabled:opacity-60"
          />
          <button
            type="submit"
            disabled={status === "sending"}
            className="bg-ink text-page rounded-full px-5 py-3 text-sm cursor-pointer border-none hover:bg-sage transition-colors disabled:opacity-60"
          >
            {status === "sending" ? "Sending..." : "Send login link"}
          </button>
        </form>

        {DEV && (
          <form onSubmit={handlePassword} className="flex flex-col gap-3 mt-8 pt-6 border-t border-ink/10">
            <p className="text-xs uppercase tracking-wider text-ink/40">Dev only</p>
            <input
              type="password"
              placeholder="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="border border-ink/20 rounded-full px-5 py-3 text-sm text-ink bg-white outline-none focus:border-sage transition-colors"
            />
            <button
              type="submit"
              className="border border-ink/20 rounded-full px-5 py-3 text-sm text-ink bg-transparent cursor-pointer hover:border-sage transition-colors"
            >
              Sign in with password
            </button>
          </form>
        )}

        {message && (
          <p role="status" className={`text-sm mt-4 ${status === "error" ? "text-red-700" : "text-ink/70"}`}>
            {message}
          </p>
        )}
      </motion.div>
    </main>
  )
}