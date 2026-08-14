import { useRef, useState, useEffect, useMemo } from "react"
import { motion, useScroll, useTransform, useMotionTemplate, useMotionValueEvent } from "framer-motion"
import SpineStrip from "./SpineStrip"

function SendIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 12h14M12 5l7 7-7 7" />
    </svg>
  )
}

const sources = [
  { name: "GitHub", angle: -80, dist: 200, spineCount: 13, items: ["repo/", ".md", ".js", ".py"] },
  { name: "Drive", angle: -10, dist: 250, spineCount: 11, items: ["docs", "videos", "transcripts"] },
  { name: "Slack", angle: 60, dist: 180, spineCount: 15, items: ["threads", "pinned messages"] },
  { name: "Zoom", angle: 120, dist: 180, spineCount: 10, items: ["recordings", "transcripts"] },
  { name: "Classroom", angle: 190, dist: 250, spineCount: 14, items: ["assignments", "announcements"] },
]

const MORPH_START = 0.22
const CONVERGE_END = 0.42
const LANDING_POINT = 0.78
const SPINE_COUNT = 25

const STAGGER = 26
const CARD_HEIGHT = 92
const MAX_SPACING = 104

function useStageSize(ref) {
  const [size, setSize] = useState({ w: 1000, h: 600 })

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const update = () => setSize({ w: el.offsetWidth, h: el.offsetHeight })
    update()
    const ro = new ResizeObserver(update)
    ro.observe(el)
    return () => ro.disconnect()
  }, [ref])

  return size
}

function useIsNarrow() {
  const [narrow, setNarrow] = useState(false)

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 600px)")
    const update = () => setNarrow(mq.matches)
    update()
    mq.addEventListener("change", update)
    return () => mq.removeEventListener("change", update)
  }, [])

  return narrow
}

// Deterministic per-line "randomness" so each connector has its own wave signature
// that stays stable across renders instead of reshuffling every frame.
function hashSeed(str) {
  let h = 0
  for (let i = 0; i < str.length; i++) h = (Math.imul(31, h) + str.charCodeAt(i)) | 0
  return h
}

function seededRandom(seed) {
  const x = Math.sin(seed) * 10000
  return x - Math.floor(x)
}

function useWaveShape(seedKey) {
  return useMemo(() => {
    const base = hashSeed(seedKey)
    const r = (i) => seededRandom(base + i * 17.31)
    const ampA = 0.16 + r(0) * 0.26
    const ampB = 0.16 + r(1) * 0.26
    const signA = r(2) > 0.5 ? 1 : -1
    // Mostly flip sign between the two control points so the curve reads as an
    // S-wave rather than a single predictable bow; occasionally keep it a soft arc.
    const signB = r(3) > 0.3 ? -signA : signA
    const t1 = 0.26 + r(4) * 0.14
    const t2 = 0.6 + r(5) * 0.16
    return { ampA, ampB, signA, signB, t1, t2 }
  }, [seedKey])
}

// Single source of truth for where each card/line starts, so the two can never disagree.
function restPosition({ angle, dist, index, count, spacing, narrow }) {
  if (narrow) {
    return {
      rx: index % 2 === 0 ? -STAGGER : STAGGER,
      ry: (index - (count - 1) / 2) * spacing,
    }
  }
  const rad = (angle * Math.PI) / 180
  return {
    rx: Math.cos(rad) * dist,
    ry: Math.sin(rad) * dist * 0.6,
  }
}

function SourceCard({
  name, items, spineCount, angle, dist,
  index, count, scrollYProgress, cardWidth, spacing, narrow,
}) {
  const { rx, ry } = restPosition({ angle, dist, index, count, spacing, narrow })

  const x = useTransform(scrollYProgress, [0, CONVERGE_END], [rx, 0])
  const y = useTransform(scrollYProgress, [0, CONVERGE_END], [ry, 0])

  const width = useTransform(scrollYProgress, [MORPH_START, CONVERGE_END], [cardWidth, 24])
  const height = useTransform(scrollYProgress, [MORPH_START, CONVERGE_END], [CARD_HEIGHT, 24])
  const borderRadius = useTransform(scrollYProgress, [MORPH_START, CONVERGE_END], [0, 9999])

  const contentOpacity = useTransform(scrollYProgress, [MORPH_START, MORPH_START + 0.06], [1, 0])
  const shellOpacity = useTransform(scrollYProgress, [CONVERGE_END - 0.03, CONVERGE_END], [1, 0])

  return (
    <motion.div
      style={{ x, y, width, height, borderRadius, opacity: shellOpacity }}
      className="absolute -translate-x-1/2 -translate-y-1/2 bg-white border border-sage overflow-hidden z-20"
    >
      <motion.div style={{ opacity: contentOpacity, width: cardWidth }} className="px-3 py-2.5">
        <p className="font-medium text-[13px] text-ink mb-2 whitespace-nowrap">{name}</p>

        <SpineStrip count={spineCount} className="h-7" />

        <p className="text-[10px] text-ink/45 mt-1.5 leading-snug whitespace-nowrap overflow-hidden text-ellipsis">
          {items.join(" · ")}
        </p>
      </motion.div>
    </motion.div>
  )
}

function ConnectorLine({
  name, angle, dist, index, count, scrollYProgress, centerX, centerY, spacing, narrow,
}) {
  const { rx, ry } = restPosition({ angle, dist, index, count, spacing, narrow })
  const { ampA, ampB, signA, signB, t1, t2 } = useWaveShape(name ?? String(index))

  const x = useTransform(scrollYProgress, [0, CONVERGE_END], [rx, 0])
  const y = useTransform(scrollYProgress, [0, CONVERGE_END], [ry, 0])

  const endX = useTransform(x, (v) => centerX + v)
  const endY = useTransform(y, (v) => centerY + v)

  const control1X = useTransform([endX, endY], ([ex, ey]) => {
    const dx = ex - centerX, dy = ey - centerY
    const len = Math.hypot(dx, dy) || 1
    const nx = -dy / len
    return centerX + dx * t1 + nx * len * ampA * signA
  })
  const control1Y = useTransform([endX, endY], ([ex, ey]) => {
    const dx = ex - centerX, dy = ey - centerY
    const len = Math.hypot(dx, dy) || 1
    const ny = dx / len
    return centerY + dy * t1 + ny * len * ampA * signA
  })
  const control2X = useTransform([endX, endY], ([ex, ey]) => {
    const dx = ex - centerX, dy = ey - centerY
    const len = Math.hypot(dx, dy) || 1
    const nx = -dy / len
    return centerX + dx * t2 + nx * len * ampB * signB
  })
  const control2Y = useTransform([endX, endY], ([ex, ey]) => {
    const dx = ex - centerX, dy = ey - centerY
    const len = Math.hypot(dx, dy) || 1
    const ny = dx / len
    return centerY + dy * t2 + ny * len * ampB * signB
  })

  const opacity = useTransform(scrollYProgress, [0.32, CONVERGE_END], [0.3, 0])
  const d = useMotionTemplate`M ${centerX} ${centerY} C ${control1X} ${control1Y}, ${control2X} ${control2Y}, ${endX} ${endY}`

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

export default function SourcesConvergeToChat() {
  const containerRef = useRef(null)
  const stageRef = useRef(null)
  const headlineRef = useRef(null)
  const { w: stageW, h: stageH } = useStageSize(stageRef)
  const { h: headlineH } = useStageSize(headlineRef)
  const narrow = useIsNarrow()

  const [landed, setLanded] = useState(false)
  const [value, setValue] = useState("")

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end end"],
  })

  useMotionValueEvent(scrollYProgress, "change", (v) => {
    if (v >= LANDING_POINT && !landed) setLanded(true)
  })

  const headlineZone = headlineH + stageH * 0.12
  const available = Math.max(stageH - headlineZone, 200)
  const centerY = narrow ? headlineZone + available / 2 : stageH * 0.55
  const centerX = stageW / 2

  const halfSpan = available / 2 - CARD_HEIGHT / 2 - 8
  const spacing = Math.max(Math.min(MAX_SPACING, halfSpan / ((sources.length - 1) / 2)), 56)

  const cardWidth = Math.min(180, stageW - 64)

  const headlineOpacity = useTransform(scrollYProgress, [0.22, 0.36], [1, 0])

  const anchor = `${centerY}px`
  const ballY = useTransform(scrollYProgress, [0, CONVERGE_END, LANDING_POINT], [anchor, anchor, anchor])
  const ballRotate = useTransform(scrollYProgress, [CONVERGE_END, LANDING_POINT], [0, 720])
  const ballTransform = useMotionTemplate`translateX(-50%) translateY(${ballY}) rotate(${ballRotate}deg)`

  const ballOpacity = useTransform(
    scrollYProgress,
    [CONVERGE_END - 0.03, CONVERGE_END, LANDING_POINT - 0.01, LANDING_POINT + 0.01],
    [0, 1, 1, 0]
  )

  const handleSubmit = (e) => {
    e.preventDefault()
    window.location.href = "/get-started"
  }

  return (
    <div ref={containerRef} className="relative">

      <motion.div
        style={{ transform: ballTransform, opacity: ballOpacity }}
        className="fixed top-0 left-1/2 w-6 h-6 bg-white border-2 border-sage rounded-full z-50 pointer-events-none"
      />

      <section className="relative h-[200vh] bg-white">
        <div ref={stageRef} className="sticky top-0 h-screen overflow-hidden">

          <motion.p
            ref={headlineRef}
            style={{ opacity: headlineOpacity }}
            className="absolute left-1/2 -translate-x-1/2 top-[6vh] font-serif text-xl sm:text-3xl text-ink text-center px-6 max-w-xs sm:max-w-md z-30"
          >
            All your materials, accessed with a simple question
          </motion.p>

          <svg
            viewBox={`0 0 ${stageW} ${stageH}`}
            width={stageW}
            height={stageH}
            className="absolute inset-0 z-10"
            aria-hidden="true"
          >
            {sources.map((s, i) => (
              <ConnectorLine
                key={s.name}
                {...s}
                index={i}
                count={sources.length}
                scrollYProgress={scrollYProgress}
                centerX={centerX}
                centerY={centerY}
                spacing={spacing}
                narrow={narrow}
              />
            ))}
          </svg>

          <div className="absolute" style={{ left: centerX, top: centerY }}>
            {sources.map((s, i) => (
              <SourceCard
                key={s.name}
                {...s}
                index={i}
                count={sources.length}
                scrollYProgress={scrollYProgress}
                cardWidth={cardWidth}
                spacing={spacing}
                narrow={narrow}
              />
            ))}
          </div>
        </div>
      </section>

      <section className="relative h-screen bg-ink flex items-center justify-center overflow-hidden px-6">
        <div className="absolute inset-0 flex flex-col justify-center gap-16 px-6">
          <SpineStrip
            count={SPINE_COUNT}
            className="w-full h-40"
            gap="gap-2"
            borderColor="border-page/70"
            hoverColor="hover:border-sage"
          />
          <SpineStrip
            count={SPINE_COUNT}
            className="w-full h-40"
            gap="gap-2"
            borderColor="border-page/70"
            hoverColor="hover:border-sage"
          />
        </div>

        <motion.form
          onSubmit={handleSubmit}
          initial={false}
          animate={{
            width: landed ? Math.min(460, stageW - 48) : 24,
            height: landed ? 56 : 24,
            borderRadius: landed ? 28 : 9999,
          }}
          transition={{ type: "spring", stiffness: 200, damping: 24 }}
          className="relative flex items-center bg-white border-2 border-sage overflow-hidden z-10"
        >
          {landed && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.15, duration: 0.25 }}
              className="flex items-center gap-3 w-full pl-5 pr-2"
            >
              <input
                value={value}
                onChange={(e) => setValue(e.target.value)}
                placeholder="Ask anything about your classes..."
                className="flex-1 bg-transparent outline-none text-sm text-ink placeholder:text-ink/50 min-w-0"
              />
              <button
                type="submit"
                aria-label="Send question"
                className="w-9 h-9 rounded-full bg-ink text-page flex items-center justify-center shrink-0 cursor-pointer border-none hover:bg-sage transition-colors"
              >
                <SendIcon />
              </button>
            </motion.div>
          )}
        </motion.form>
      </section>
    </div>
  )
}