import { useEffect, useRef } from 'react'
import { gsap } from 'gsap'
import { scrollStore } from '../lib/scrollStore'
import { curtainTo } from '../lib/curtain'

const SECTIONS = [
  { id: 'top', label: 'intro' },
  { id: 'work', label: 'work' },
  { id: 'labs', label: 'labs' },
  { id: 'services', label: 'services' },
  { id: 'process', label: 'process' },
  { id: 'collective', label: 'collective' },
  { id: 'contact', label: 'contact' },
]

/**
 * The thread rail — a single vertical thread on the right edge that draws
 * itself as you travel, knotted at each section. It answers "where am I, how
 * far is left" without a chunky scrollbar, and each knot is a shortcut that
 * crosses the curtain. Blend-difference keeps it legible over paper AND ink.
 */
export default function ThreadRail() {
  const thread = useRef<HTMLDivElement>(null)
  const dots = useRef<(HTMLButtonElement | null)[]>([])

  useEffect(() => {
    let offsets: number[] = []
    const measure = () => {
      offsets = SECTIONS.map((s) => {
        const el = document.getElementById(s.id)
        return el ? el.getBoundingClientRect().top + window.scrollY : 0
      })
    }
    measure()
    window.addEventListener('load', measure)
    window.addEventListener('resize', measure)
    const t = window.setTimeout(measure, 1500)
    if (document.fonts?.ready) void document.fonts.ready.then(measure)

    const tick = () => {
      if (thread.current) {
        thread.current.style.transform = `scaleY(${scrollStore.progress})`
      }
      const y = window.scrollY + window.innerHeight * 0.4
      let active = 0
      for (let i = 0; i < offsets.length; i++) if (y >= offsets[i]) active = i
      dots.current.forEach((d, i) => {
        if (d) d.dataset.active = i === active ? '1' : '0'
      })
    }
    gsap.ticker.add(tick)

    return () => {
      gsap.ticker.remove(tick)
      window.removeEventListener('load', measure)
      window.removeEventListener('resize', measure)
      window.clearTimeout(t)
    }
  }, [])

  return (
    <nav
      aria-label="sections"
      className="pointer-events-none fixed top-1/2 right-5 z-[60] hidden -translate-y-1/2 xl:block xl:right-8"
    >
      <div className="relative h-48 w-px rounded-full bg-line">
        {/* The drawn thread */}
        <div
          ref={thread}
          className="absolute inset-0 origin-top rounded-full bg-thread"
          style={{ transform: 'scaleY(0)' }}
        />

        {SECTIONS.map((s, i) => (
          <button
            key={s.id}
            ref={(el) => {
              dots.current[i] = el
            }}
            onClick={() => curtainTo(s.id)}
            data-cursor-label="go"
            aria-label={`go to ${s.label}`}
            className="group pointer-events-auto absolute left-1/2 -translate-x-1/2 -translate-y-1/2 p-2"
            style={{ top: `${(i / (SECTIONS.length - 1)) * 100}%` }}
          >
            <span className="block h-1.5 w-1.5 rounded-full bg-white mix-blend-difference transition-transform duration-300 group-hover:scale-150 group-data-[active=1]:scale-[1.7]" />
            <span className="absolute top-1/2 right-5 -translate-y-1/2 text-[0.7rem] font-medium whitespace-nowrap text-white opacity-0 mix-blend-difference transition-opacity duration-300 group-hover:opacity-100">
              {s.label}
            </span>
          </button>
        ))}
      </div>
    </nav>
  )
}
