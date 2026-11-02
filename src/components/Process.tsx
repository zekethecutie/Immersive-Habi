import { useEffect, useRef } from 'react'
import { gsap } from 'gsap'
import { prefersReducedMotion } from '../lib/anim'

const STEPS = [
  {
    n: '01',
    title: 'discover',
    line:
      'We sit with your problem until it becomes ours. Strategy, references, and one sentence the whole project has to prove.',
  },
  {
    n: '02',
    title: 'weave',
    line:
      'Design and code in the same hand, in the same week. You watch it grow in a live build, not in a deck of promises.',
  },
  {
    n: '03',
    title: 'finish',
    line:
      'Edges tucked, motion tuned, performance audited. We ship it, measure it, and stay for thirty days of care.',
  },
]

/**
 * The pinned process narrative — the studio's answer to sticky scroll-morph
 * storytelling. The viewport holds still for three screens of scroll while the
 * copy steps forward and, behind it, the shared world morphs the knot from
 * solid cloth to wireframe to dissolved thread (three extra keyframes anchored
 * inside this section drive that; see Scene KEYS).
 *
 * Step opacity is plain ticker math off the section rect — deterministic, no
 * scrub tweens to drift out of sync.
 */
export default function Process() {
  const root = useRef<HTMLElement>(null)
  const steps = useRef<(HTMLDivElement | null)[]>([])
  const index = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const el = root.current
    if (!el) return

    if (prefersReducedMotion()) {
      // No pin choreography: show every step stacked and fully opaque.
      steps.current.forEach((s) => {
        if (s) {
          s.style.opacity = '1'
          s.style.transform = 'none'
          s.style.position = 'relative'
        }
      })
      return
    }

    const tick = () => {
      const r = el.getBoundingClientRect()
      const vh = window.innerHeight
      const total = Math.max(1, r.height - vh)
      const p = Math.min(1, Math.max(0, -r.top / total))

      steps.current.forEach((s, i) => {
        if (!s) return
        const center = (i + 0.5) / STEPS.length
        const w = 1 - Math.min(1, Math.abs(p - center) / (1 / STEPS.length))
        const eased = w * w * (3 - 2 * w)
        s.style.opacity = eased.toFixed(3)
        s.style.transform = `translateY(${((p - center) * -90).toFixed(1)}px)`
        s.style.visibility = eased < 0.02 ? 'hidden' : 'visible'
      })

      if (index.current) {
        const active = Math.min(STEPS.length - 1, Math.max(0, Math.floor(p * STEPS.length)))
        index.current.textContent = `${STEPS[active].n} / 03`
      }
    }
    gsap.ticker.add(tick)
    tick()

    return () => gsap.ticker.remove(tick)
  }, [])

  return (
    <section id="process" ref={root} className="relative h-[320svh]">
      {/* Journey anchors: the world reads these to morph the knot across the pin. */}
      <div id="process-a" className="absolute top-0 h-px w-px" aria-hidden />
      <div id="process-b" className="absolute top-[46%] h-px w-px" aria-hidden />
      <div id="process-c" className="absolute top-[92%] h-px w-px" aria-hidden />

      <div className="sticky top-0 flex h-svh flex-col justify-center overflow-hidden px-5 sm:px-8">
        <div className="mx-auto w-full max-w-[76rem]">
          <div className="flex items-center gap-4 border-t border-line pt-4">
            <span className="text-[0.78rem] font-semibold text-iris tabular-nums">04</span>
            <span className="h-px flex-1 bg-line" />
            <span
              ref={index}
              className="text-[0.78rem] font-medium tracking-[0.1em] text-ink-faint tabular-nums"
            >
              01 / 03
            </span>
          </div>

          <h2 className="u-display mt-8 text-section sm:mt-10">how it gets woven.</h2>

          {/* Stacked steps; the ticker fades and drifts whichever is current. */}
          <div className="relative mt-10 h-[16rem] sm:h-[14rem]">
            {STEPS.map((s, i) => (
              <div
                key={s.n}
                ref={(node) => {
                  steps.current[i] = node
                }}
                className="absolute inset-0 max-w-[46ch]"
                style={{ opacity: i === 0 ? 1 : 0 }}
              >
                <span className="u-display block text-[3.4rem] leading-none text-iris/25 sm:text-[4.6rem]">
                  {s.n}
                </span>
                <h3 className="u-display mt-3 text-[2rem] leading-none sm:text-[2.8rem]">
                  {s.title}
                </h3>
                <p className="mt-4 text-lede leading-[1.4] font-medium text-ink-soft text-pretty">
                  {s.line}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* The knot is becoming thread as you hold here, so name the state
            change in the corner and let a hairline mark the way onward. */}
        <div className="pointer-events-none absolute bottom-7 left-1/2 flex -translate-x-1/2 flex-col items-center gap-3">
          <span className="u-label text-ink-faint">cloth → wire → thread</span>
          <span className="block h-12 w-px overflow-hidden bg-line">
            <span className="block h-1/2 w-px animate-[habi-cue_1.8s_ease-in-out_infinite] bg-iris" />
          </span>
        </div>
      </div>
    </section>
  )
}
