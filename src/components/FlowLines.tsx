import { useEffect, useRef } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { prefersReducedMotion } from '../lib/anim'
import { scrollStore } from '../lib/scrollStore'

gsap.registerPlugin(ScrollTrigger)

/**
 * The threads.
 *
 * lusion.co's page is stitched together by hairlines that are alive — they
 * stretch, draw and bow as you move through the site rather than sitting there
 * as static borders. This is our version of that idea.
 *
 * A fixed layer of vertical threads spanning the viewport. Each frame the path
 * is regenerated from three real inputs: scroll progress (drives how far each
 * thread has been "woven"), smoothed velocity (drives how far it bows sideways,
 * spring-damped so it whips and settles), and a per-thread phase so they never
 * move in lockstep. Nothing here is a canned animation loop — the geometry is
 * computed from the page's actual motion, which is what makes it read as
 * physical.
 */

const THREADS = [
  { x: 8, phase: 0.0, amp: 1.0, tone: 0.1 },
  { x: 23, phase: 1.7, amp: 0.55, tone: 0.16 },
  { x: 38, phase: 3.1, amp: 0.85, tone: 0.08 },
  { x: 50, phase: 4.4, amp: 0.4, tone: 0.2 },
  { x: 63, phase: 0.9, amp: 0.8, tone: 0.1 },
  { x: 78, phase: 2.6, amp: 0.6, tone: 0.15 },
  { x: 92, phase: 5.2, amp: 0.95, tone: 0.09 },
]

const ROWS = 8

/** Catmull-Rom through the sample points, flattened to cubic segments. */
function smoothPath(pts: Array<[number, number]>) {
  if (pts.length < 2) return ''
  let d = `M ${pts[0][0].toFixed(2)} ${pts[0][1].toFixed(2)}`
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i]
    const p1 = pts[i]
    const p2 = pts[i + 1]
    const p3 = pts[i + 2] ?? p2
    const c1x = p1[0] + (p2[0] - p0[0]) / 6
    const c1y = p1[1] + (p2[1] - p0[1]) / 6
    const c2x = p2[0] - (p3[0] - p1[0]) / 6
    const c2y = p2[1] - (p3[1] - p1[1]) / 6
    d += ` C ${c1x.toFixed(2)} ${c1y.toFixed(2)}, ${c2x.toFixed(2)} ${c2y.toFixed(2)}, ${p2[0].toFixed(2)} ${p2[1].toFixed(2)}`
  }
  return d
}

export default function FlowLines() {
  const refs = useRef<(SVGPathElement | null)[]>([])

  useEffect(() => {
    if (prefersReducedMotion()) return
    const reduced = window.matchMedia('(max-width: 640px)').matches

    // Velocity is smoothed once here and shared by every thread, with a spring
    // on top so a fast flick whips the threads and they overshoot before settling.
    const spring = { x: 0, v: 0 }
    let raf = 0
    let last = performance.now()

    const tick = () => {
      const now = performance.now()
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000))
      last = now

      const w = window.innerWidth
      const h = window.innerHeight
      const target = Math.max(-1, Math.min(1, scrollStore.velocity * 0.00055))
      spring.v += ((target - spring.x) * 62 - spring.v * 9) * dt
      spring.x += spring.v * dt
      const whip = Math.max(-1.6, Math.min(1.6, spring.x))

      for (let i = 0; i < THREADS.length; i++) {
        const el = refs.current[i]
        if (!el) continue
        const th = THREADS[i]
        const pts: Array<[number, number]> = []
        for (let r = 0; r <= ROWS; r++) {
          const u = r / ROWS
          const y = u * h
          // Pinned at both edges so threads stay anchored while the middle drags.
          const anchor = Math.sin(Math.PI * u)
          const wobble = Math.sin(u * 5.4 + th.phase + scrollStore.progress * 11) * 0.018 * w
          pts.push([th.x * 0.01 * w + (whip * th.amp + wobble) * anchor, y])
        }
        el.setAttribute('d', smoothPath(pts))
        // The weave: each thread is drawn further into the page as you scroll.
        el.style.strokeDashoffset = String((1 - scrollStore.progress) * 1000 * (0.6 + th.amp * 0.4))
      }
      raf = requestAnimationFrame(tick)
    }

    if (!reduced) raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [])

  return (
    <div
      className="pointer-events-none fixed inset-0 -z-10"
      aria-hidden
      style={{ opacity: 0.9 }}
    >
      <svg className="h-full w-full" preserveAspectRatio="none">
        {THREADS.map((th, i) => (
          <path
            key={th.x}
            ref={(el) => {
              refs.current[i] = el
            }}
            fill="none"
            stroke="currentColor"
            strokeWidth={1}
            strokeDasharray="1000 1000"
            className="text-ink"
            style={{ opacity: th.tone }}
          />
        ))}
      </svg>
    </div>
  )
}

/**
 * A hairline that draws itself open across the viewport when it scrolls into
 * view — the section-level version of the same idea, used wherever a border
 * would otherwise just appear.
 */
export function Rule({
  className = '',
  delay = 0,
}: {
  className?: string
  delay?: number
}) {
  const el = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const node = el.current
    if (!node) return
    if (prefersReducedMotion()) return
    const ctx = gsap.context(() => {
      gsap.fromTo(
        node,
        { scaleX: 0 },
        {
          scaleX: 1,
          duration: 1.5,
          ease: 'power3.inOut',
          delay,
          scrollTrigger: { trigger: node, start: 'top 88%', once: true },
        },
      )
    }, node)
    return () => ctx.revert()
  }, [delay])

  return (
    <span
      ref={el}
      className={`block h-px w-full origin-left bg-line ${className}`}
      aria-hidden
    />
  )
}
