import { motion } from "framer-motion"
import { useTypewriter } from "../hooks/useTypewriter"

export default function BookSpine({ book, isOpen, onClick, index = 0 }) {
  const title = useTypewriter(isOpen ? book.title : "", 35, 150)
  const meta = useTypewriter(isOpen ? book.date : "", 20, 700)
  const detail = useTypewriter(isOpen ? book.detail : "", 20, 1200)

  const leaning = !isOpen && index % 6 === 2
  const heightPct = 60 + ((index * 37) % 41)

  return (
    <motion.button
      layout
      onClick={onClick}
      aria-expanded={isOpen}
      aria-label={isOpen ? `Close ${book.title}` : `Open ${book.title}`}
      animate={{
        flexGrow: isOpen ? 10 : 1,
        rotate: leaning ? 7 : 0,
        height: isOpen ? 130 : `${heightPct}%`,
        backgroundColor: isOpen ? "#FFFFFF" : "rgba(255,255,255,0)",
      }}
      transition={{ type: "spring", stiffness: 260, damping: 26 }}
      style={{
        flexBasis: 0,
        flexShrink: 1,
        minWidth: 0,
        transformOrigin: "bottom right",
        borderWidth: 1,
        borderRadius: 3,
        borderStyle: "solid",
        borderColor: book.accent ? "#8FA089" : "#FFFFFF",
      }}
      className="overflow-hidden p-0 cursor-pointer"
    >
      {isOpen && (
        <div className="p-3 h-full flex flex-col justify-end text-ink">
          <p className="font-medium text-sm mb-1 truncate">{title}</p>
          <p className="text-xs opacity-70 mb-0.5 truncate">{meta}</p>
          <p className="font-mono text-[11px] opacity-70 truncate">{detail}</p>
        </div>
      )}
    </motion.button>
  )
}