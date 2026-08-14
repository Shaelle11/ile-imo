import { useState, useEffect } from "react"
import { motion } from "framer-motion"
import Logomark from "../assets/ile-imo-logomark.svg?react"

export default function LogoReveal({ startDelay = 400 }) {
  const [isOpen, setIsOpen] = useState(false)

  useEffect(() => {
    const timer = setTimeout(() => setIsOpen(true), startDelay)
    return () => clearTimeout(timer)
  }, [startDelay])

  return (
    <div className="flex items-center gap-3">
      <motion.div
        animate={{ scale: isOpen ? [1, 1.15, 1] : 1 }}
        transition={{ duration: 0.4 }}
        className=" w-15 h-15 items-center"
      >
        <Logomark className="w-full h-full" />
      </motion.div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: isOpen ? "1fr" : "0fr",
          transition: "grid-template-columns 0.5s ease",
        }}
      >
        <span className="overflow-hidden whitespace-nowrap min-w-0">
          <motion.span
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: isOpen ? 1 : 0, x: isOpen ? 0 : -8 }}
            transition={{ delay: 0.15, duration: 0.3 }}
            className="font-serif text-ink text-2xl inline-block"
          >
            Ilé-ìmọ
          </motion.span>
        </span>
      </div>
    </div>
  )
}