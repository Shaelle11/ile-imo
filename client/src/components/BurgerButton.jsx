import { useState } from "react"
import { motion, AnimatePresence } from "framer-motion"
import burger from "../assets/cropped-1.svg"
import splash from "../assets/cropped-6.svg"

export default function BurgerButton({ onClick }) {
  const [hovered, setHovered] = useState(false)
  const [pressed, setPressed] = useState(false)

  const handleClick = () => {
    setPressed(true)
    onClick?.()
    setTimeout(() => setPressed(false), 600)
  }

  return (
    <button
      onClick={handleClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      aria-label="Open Sidebar Menu"
      className="md:hidden relative w-10 h-10 bg-transparent border-none cursor-pointer p-0"
    >
      <img src={burger} alt="" className="absolute inset-0 w-full h-full z-10" />

      <AnimatePresence>
        {(hovered || pressed) && (
          <motion.img
            src={splash}
            alt=""
            initial={{ scale: 0.5, opacity: 0 }}
           animate={{
              scale: pressed ? 1.15 : 0.85,
              opacity: pressed ? 1 : 0.5,
            }}
            exit={{ scale: 0.5, opacity: 0 }}
            transition={{ type: "spring", stiffness: 300, damping: 18 }}
            style={{ transformOrigin: "bottom left" }}
            className="absolute -top-3 -right-3 w-7 h-7 z-20 pointer-events-none"
          />
        )}
      </AnimatePresence>
    </button>
  )
}