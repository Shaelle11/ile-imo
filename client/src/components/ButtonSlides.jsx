import { motion } from "framer-motion"
import { useState } from "react"

export default function ButtonSlides({
  children,
  onClick,
  className = "",
  href,
  variant = "dark",
}) {
  const Component = href ? motion.a : motion.button
  const [isHovered, setIsHovered] = useState(false)
  const isLight = variant === "light"

  return (
    <Component
      href={href}
      onClick={onClick}
      onHoverStart={() => setIsHovered(true)}
      onHoverEnd={() => setIsHovered(false)}
      className={[
        "group relative inline-flex items-center justify-center overflow-hidden rounded-full px-6 py-3 text-sm font-medium cursor-pointer transition-colors duration-300",
        isLight ? "bg-page text-ink" : "bg-ink text-page",
        className,
      ].join(" ")}
    >
      <motion.span
        initial={{ scaleX: 0 }}
        animate={{ scaleX: isHovered ? 1 : 0 }}
        transition={{ duration: 0.38, ease: "easeOut" }}
        style={{ transformOrigin: "right center" }}
        className="absolute inset-0 z-0 rounded-full bg-sage"
      />

      <span
        className={[
          "relative z-10 transition-colors duration-300",
          isHovered ? "text-ink" : isLight ? "text-ink" : "text-page",
        ].join(" ")}
      >
        {children}
      </span>
    </Component>
  )
}