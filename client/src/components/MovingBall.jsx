import { useRef } from "react"
import { motion, useScroll, useTransform, useMotionTemplate } from "framer-motion"

const sources = [
  { name: "GitHub", angle: -80, dist: 200 },
  { name: "Drive", angle: -10, dist: 250 },
  { name: "Slack", angle: 60, dist: 180 },
  { name: "Zoom", angle: 120, dist: 180 },
  { name: "Classroom", angle: 190, dist: 250 },
]
const CENTER_X = 500
const CENTER_Y = 130
const SPINE_COUNT = 28

function SourceCard({ name, angle, dist, scrollYProgress }) {
  const rad = (angle * Math.PI) / 180
  const x = useTransform(scrollYProgress, [0, 0.3], [Math.cos(rad) * dist, 0])
  const y = useTransform(scrollYProgress, [0, 0.3], [Math.sin(rad) * dist * 0.6, 0])
  const opacity = useTransform(scrollYProgress, [0.18, 0.3], [1, 0])

  return (
    <motion.div
      style={{ x, y, opacity }}
      className="absolute left-1/2 top-[20vh] -translate-x-1/2 -translate-y-1/2 bg-page border border-ink/15 rounded-lg px-4 py-2 text-sm text-ink shadow-sm z-20"
    >
      {name}
    </motion.div>
  )
}

function ConnectorLine({ angle, dist, scrollYProgress, centerX, centerY }) {
  const rad = (angle * Math.PI) / 180
  const x = useTransform(scrollYProgress, [0, 0.3], [Math.cos(rad) * dist, 0])
  const y = useTransform(scrollYProgress, [0, 0.3], [Math.sin(rad) * dist * 0.6, 0])
  const endX = useTransform(x, (v) => centerX + v)
  const endY = useTransform(y, (v) => centerY + v)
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
  const opacity = useTransform(scrollYProgress, [0.18, 0.3], [0.9, 0])
  const d = useMotionTemplate`M ${centerX} ${centerY} Q ${controlX} ${controlY} ${endX} ${endY}`

  return (
    <motion.path d={d} style={{ opacity }} fill="none" stroke="#1E1B17"
      strokeWidth="1.2" strokeDasharray="2 8" strokeLinecap="round" />
  )
}

export default function SourcesConvergeToChat() {
  const sectionRef = useRef(null)
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start start", "end end"],
  })

  const headlineOpacity = useTransform(scrollYProgress, [0, 0.18], [1, 0])

  // Travel — the ball forms once sources converge, then falls all the way into section two
  const ballFormScale = useTransform(scrollYProgress, [0.22, 0.32], [0, 1])
  const ballY = useTransform(scrollYProgress, [0.3, 1], ["20vh", "160vh"])

  // Capsule open — only in the final stretch, once it's arrived in the ink section
  const ballWidth = useTransform(scrollYProgress, [0.82, 0.96], [24, 320])
  const ballHeight = useTransform(scrollYProgress, [0.82, 0.96], [24, 56])
  const ballRadius = useTransform(scrollYProgress, [0.82, 0.9], [9999, 28])
  const chatTextOpacity = useTransform(scrollYProgress, [0.88, 1], [0, 1])

  return (
    <div ref={sectionRef} className="relative min-h-[300vh] overflow-x-hidden">
      <svg viewBox="0 0 1000 260" className="absolute top-0 left-0 w-full h-[100vh] z-10" aria-hidden="true" preserveAspectRatio="xMidYMin meet">
        {sources.map((s) => (
          <ConnectorLine key={s.name} {...s} scrollYProgress={scrollYProgress} centerX={CENTER_X} centerY={CENTER_Y} />
        ))}
      </svg>

      <motion.p
        style={{ opacity: headlineOpacity }}
        className="absolute left-1/2 top-[20vh] -translate-x-1/2 -translate-y-1/2 font-serif text-2xl text-ink text-center px-8 max-w-lg z-30"
      >
        Your class materials, scattered everywhere
      </motion.p>

      {sources.map((s) => (
        <SourceCard key={s.name} {...s} scrollYProgress={scrollYProgress} />
      ))}

      <motion.div
        style={{
          x: "-50%",
          top: ballY,
          scale: ballFormScale,
          width: ballWidth,
          height: ballHeight,
          borderRadius: ballRadius,
        }}
        className="absolute left-1/2 bg-page border-2 border-sage shadow-2xl z-50 flex items-center justify-center overflow-hidden"
      >
        <motion.span style={{ opacity: chatTextOpacity }} className="text-sm text-ink/70 px-6 text-center whitespace-nowrap">
          Ask anything about your classes...
        </motion.span>
      </motion.div>

      <section className="h-screen w-full bg-paper" />

      <section className="h-[200vh] w-full bg-ink flex flex-col justify-center gap-3 px-6">
        {[0, 1].map((row) => (
          <div key={row} className="flex gap-1 w-full">
            {Array.from({ length: SPINE_COUNT }).map((_, i) => (
              <div key={i} className="flex-1 h-32 bg-page/90 hover:bg-sage transition-colors duration-200 rounded-[1px]" />
            ))}
          </div>
        ))}
      </section>
    </div>
  )
}