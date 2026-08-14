import { useTransform, useMotionTemplate, motion } from "framer-motion"

export default function ConnectorLine({ angle, dist, scrollYProgress, centerX, centerY }) {
  const rad = (angle * Math.PI) / 180
  const x = useTransform(scrollYProgress, [0, 0.6], [Math.cos(rad) * dist, 0])
  const y = useTransform(scrollYProgress, [0, 0.6], [Math.sin(rad) * dist * 0.6, 0])

  const endX = useTransform(x, (v) => centerX + v)
  const endY = useTransform(y, (v) => centerY + v)

  // A curve control point offset perpendicular to the line, proportional to its current length —
  // so the bend relaxes naturally as the line shortens, instead of staying a fixed, awkward hook.
  const controlX = useTransform([endX, endY], ([ex, ey]) => {
    const dx = ex - centerX, dy = ey - centerY
    const len = Math.hypot(dx, dy) || 1
    return centerX + dx / 2 + (-dy / len) * (len * 0.18)
  })
  const controlY = useTransform([endX, endY], ([ex, ey]) => {
    const dx = ex - centerX, dy = ey - centerY
    const len = Math.hypot(dx, dy) || 1
    return centerY + dy / 2 + (dx / len) * (len * 0.18)
  })

  const opacity = useTransform(scrollYProgress, [0.4, 0.6], [0.9, 0])

  const d = useMotionTemplate`M ${centerX} ${centerY} Q ${controlX} ${controlY} ${endX} ${endY}`

  return (
    <motion.path
      d={d}
      style={{ opacity }}
      fill="none"
      stroke="#1E1B17"
      strokeWidth="1.2"
      strokeDasharray="2 8"
      strokeLinecap="round"
    />
  )
}