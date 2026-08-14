import { useState } from "react"
import { motion, AnimatePresence } from "framer-motion"
import CitationChip from "../components/CitationChip"
import { Link } from "react-router-dom"

const demoThread = [
  {
    role: "user",
    text: "What did we cover about chunking strategy?",
  },
  {
    role: "assistant",
    text: "You covered it twice. In week 6 the focus was on why fixed-size chunks break semantic meaning at boundaries, and week 8 introduced overlap as the mitigation. The rule of thumb given was 10 to 20 percent overlap, enough to preserve context across a split without duplicating too much.",
    citations: [
      { label: "week6/lecture.md", detail: "L42–L58", href: "#" },
      { label: "Session 8 recording", detail: "31:20", href: "#" },
    ],
  },
  {
    role: "user",
    text: "Where's the assignment brief for that?",
  },
  {
    role: "assistant",
    text: "It's in the Drive folder, under Assignment 3. The brief asks you to compare two chunking approaches on the same corpus and report retrieval accuracy for each.",
    citations: [{ label: "Assignment 3 brief.docx", detail: "Drive", href: "#" }],
  },
]

export default function Showcase() {
  const [visible, setVisible] = useState(1)

  return (
    <main className="min-h-screen bg-paper px-6 py-16">
      <div className="max-w-2xl mx-auto">
        <header className="mb-10">
          <p className="text-xs uppercase tracking-wider text-ink/40 mb-2">Demo</p>
          <h1 className="font-serif text-3xl text-ink mb-3">
            See how it answers
          </h1>
          <p className="text-sm text-ink/60 leading-relaxed max-w-md">
            This is a sample conversation using a connected GitHub repo, Drive folder, and Zoom recordings. Every answer links back to where it came from.
          </p>
        </header>

        <ol className="list-none p-0 m-0 flex flex-col gap-6 mb-10">
          {demoThread.slice(0, visible).map((msg, i) => (
            <motion.li
              key={i}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35 }}
              className={msg.role === "user" ? "self-end max-w-[80%]" : "max-w-full"}
            >
              {msg.role === "user" ? (
                <p className="bg-ink text-page rounded-2xl rounded-br-sm px-4 py-2.5 text-sm">
                  {msg.text}
                </p>
              ) : (
                <div>
                  <p className="text-sm text-ink leading-relaxed mb-3">{msg.text}</p>
                  <ul className="list-none p-0 m-0 flex flex-wrap gap-2">
                    {msg.citations.map((c) => (
                      <li key={c.label}>
                        <CitationChip {...c} />
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </motion.li>
          ))}
        </ol>

        <AnimatePresence>
          {visible < demoThread.length && (
            <motion.button
              exit={{ opacity: 0 }}
              onClick={() => setVisible((v) => v + 1)}
              className="text-sm text-ink/60 hover:text-sage transition-colors bg-transparent border-none cursor-pointer p-0 mb-12"
            >
              Continue the conversation →
            </motion.button>
          )}
        </AnimatePresence>

      {visible === demoThread.length && (
          <motion.section
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="border-t border-ink/10 pt-8"
          >
            <h2 className="font-serif text-xl text-ink mb-2">Try it on your own material</h2>
            <p className="text-sm text-ink/60 mb-5 max-w-sm">
              Sign in to connect a repo and ask it anything. Your material stays private to you.
            </p>
            <Link
              to="/login"
              className="inline-block bg-ink text-page rounded-full px-6 py-3 text-sm no-underline hover:bg-sage transition-colors"
            >
              Get started
            </Link>
          </motion.section>
        )}
      </div>
    </main>
  )
}

