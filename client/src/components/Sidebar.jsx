import { motion, AnimatePresence } from "framer-motion"
import NavLink from "./NavLink"
import ButtonSlides from "./ButtonSlides"

export default function Sidebar({ isOpen, onClose }) {
  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            onClick={onClose}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="fixed inset-0 bg-ink/40 z-40"
          />

          <motion.aside
            initial={{ x: "-100%" }}
            animate={{ x: 0 }}
            exit={{ x: "-100%" }}
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
            className="fixed top-0 left-0 h-full w-64 bg-white z-50 p-6 flex flex-col"
          >
            <button
              onClick={onClose}
              aria-label="Close menu"
              className="self-end text-ink text-2xl bg-transparent border-none cursor-pointer mb-8"
            >
              ✕
            </button>

            <nav aria-label="Mobile navigation" className="flex flex-col gap-2 mb-auto">
              <NavLink href="#">About</NavLink>
              <NavLink href="#">Contact</NavLink>
              <NavLink href="#">Help</NavLink>
            </nav>
<div className="flex flex-col gap-4">
<ButtonSlides href="/login" className="w-full">
              Sign in
            </ButtonSlides>
            <ButtonSlides href="/get-started" className="w-full">
              See Demo
            </ButtonSlides></div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  )
}