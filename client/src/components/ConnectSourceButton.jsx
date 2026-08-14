import { useState } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { supabase } from "../lib/supabaseClient"

const providers = [
  { id: "github", name: "GitHub" },
  { id: "drive", name: "Google Drive" },
]

export default function ConnectSourceButton() {
  const [open, setOpen] = useState(false)
  const [email, setEmail] = useState("")
  const [status, setStatus] = useState(null)

  const handleConnect = async (e) => {
    e.preventDefault()
    setStatus("sending")
    const { error } = await supabase.auth.signInWithOtp({ email })
    setStatus(error ? error.message : "Check your email for a login link")
  }

  return (
    <div>
      <div className="flex gap-3">
        {providers.map((p) => (
          <button
            key={p.id}
            onClick={() => setOpen(true)}
            className="border border-ink/20 rounded-full px-5 py-2.5 text-sm text-ink bg-transparent cursor-pointer hover:border-sage hover:text-sage transition-colors"
          >
            Connect {p.name}
          </button>
        ))}
      </div>

      <AnimatePresence>
        {open && (
          <motion.form
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            onSubmit={handleConnect}
            className="overflow-hidden mt-5"
          >
            <p className="text-xs text-ink/50 mb-3">
              Sign in first so your connected material stays private to you.
            </p>
            <div className="flex gap-2 max-w-sm">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="flex-1 border border-ink/20 rounded-full px-4 py-2.5 text-sm text-ink bg-white outline-none focus:border-sage transition-colors min-w-0"
              />
              <button
                type="submit"
                disabled={status === "sending"}
                className="bg-ink text-page rounded-full px-5 py-2.5 text-sm cursor-pointer border-none hover:bg-sage transition-colors disabled:opacity-50"
              >
                {status === "sending" ? "Sending" : "Continue"}
              </button>
            </div>
            {status && status !== "sending" && (
              <p className="text-xs text-ink/60 mt-3">{status}</p>
            )}
          </motion.form>
        )}
      </AnimatePresence>
    </div>
  )
}