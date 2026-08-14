import { useState } from "react"
import { motion } from "framer-motion"

const SPINE_COUNT = 25

function SpineRow() {
  return (
    <div className="flex items-end gap-2 w-full h-40">
      {Array.from({ length: SPINE_COUNT }).map((_, i) => {
        const tilt = i % 7 === 3 ? -6 : i % 11 === 5 ? 4 : 0
        return (
          <div
            key={i}
            className="flex-1 rounded border-r-2 border-page/70 hover:border-sage transition-colors duration-200"
            style={{
              height: `${72 + ((i * 29) % 29)}%`,
              transform: `rotate(${tilt}deg)`,
              transformOrigin: "bottom right",
            }}
          />
        )
      })}
    </div>
  )
}

export default function ChatEntrySection() {
  const [value, setValue] = useState("")

  const handleSubmit = (e) => {
    e.preventDefault()
    window.location.href = "/get-started"
  }

  return (
    <section className="relative bg-ink min-h-screen flex items-center overflow-hidden">
      <div className="absolute inset-0 flex flex-col justify-center gap-16 px-8">
        <SpineRow />
        <SpineRow />
      </div>

      <motion.form
        onSubmit={handleSubmit}
        initial={{ scale: 0.2, opacity: 0 }}
        whileInView={{ scale: 1, opacity: 1 }}
        viewport={{ once: true, amount: 0.6 }}
        transition={{ type: "spring", stiffness: 220, damping: 18 }}
        className="relative mx-auto w-[min(86vw,28rem)] flex items-center gap-3 rounded-full border-2 border-sage bg-white px-5 py-3 z-10"
      >
        <input
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Ask anything about your classes..."
          className="flex-1 bg-transparent outline-none text-sm text-ink placeholder:text-ink/50 min-w-0"
        />
        <button type="submit" className="text-sm text-ink font-medium shrink-0 cursor-pointer bg-transparent border-none">
          Ask
        </button>
      </motion.form>
    </section>
  )
}