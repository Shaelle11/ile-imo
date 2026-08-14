import { useState } from "react"
import { motion } from "framer-motion"
import LogoReveal from "./LogoReveal"
import NavLink from "./NavLink"
import ButtonSlides from "./ButtonSlides"
import BurgerButton from "./BurgerButton"

export default function Nav({ onMenuClick }) {
  const [landed, setLanded] = useState(false)

  return (
    <motion.nav
      initial={{ y: -400, width: 64, height: 64, borderRadius: 32 }}
      animate={{
        y: landed ? 0 : [-400, 0, -30, 0, -12, 0],
        width: landed ? "100%" : 64,
        height: landed ? "auto" : 64,
        borderRadius: landed ? 40 : 32,
      }}
      onAnimationComplete={() => {
        if (!landed) setLanded(true)
      }}
      transition={
        landed
          ? { duration: 0.45, ease: "easeOut" }
          : { duration: 0.9, times: [0, 0.5, 0.65, 0.8, 0.9, 1], ease: "easeOut" }
      }
      style={{ transformOrigin: "top center", marginInline: "auto" }}
      className="bg-white overflow-hidden flex justify-center items-center"
    >
      {landed && (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.1 }}
          className="flex w-full justify-between items-center px-8 py-1"
        >
          <LogoReveal />

          <nav aria-label="Main navigation" className="hidden md:flex gap-6 items-center">
            <NavLink href="#">Help</NavLink>
            <NavLink href="/login">Sign In</NavLink>
            <ButtonSlides href="/get-started" variant="dark">See Demo</ButtonSlides>
          </nav>

          <BurgerButton onClick={onMenuClick} />
        </motion.div>
      )}
    </motion.nav>
  )
}