import { motion } from "framer-motion"

export default function NavLink({ href, children }) {
  return (
    <a href={href} className="relative text-ink text-sm font-semibold no-underline group px-2 py-1">
      <span className="relative z-10 group-hover:text-sage transition-colors duration-300">
        {children}
      </span>
      <motion.span
        initial={{ scaleX: 0 }}
        whileHover={{ scaleX: 1 }}
        transition={{ duration: 0.3, ease: "easeOut" }}
        className=""
      />
    </a>
  )
}