import { useEffect, useState } from 'react'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Logo from './Logo'
import { Magnetic } from './Reveal'
import { curtainTo } from '../lib/curtain'
import { scrollStore } from '../lib/scrollStore'

const LINKS = [
  { id: 'work', label: 'work' },
  { id: 'labs', label: 'labs' },
  { id: 'space', label: 'the dive' },
  { id: 'services', label: 'services' },
  { id: 'wardrobe', label: 'wardrobe' },
  { id: 'process', label: 'process' },
  { id: 'collective', label: 'collective' },
]

/** Every section the nav can highlight, in document order. */
const TRACKED = ['top', ...LINKS.map((l) => l.id), 'contact']

/**
 * Nav — a floating frosted pill, iOS-adjacent.
 * Starts as a quiet full-width bar, condenses into a centred glass pill once
 * you scroll so it never competes with the work. The current section stays lit
 * (scroll-driven), so the bar doubles as a you-are-here marker — and it lists
 * process, which the earlier version quietly dropped.
 */
export default function Nav() {
  const [scrolled, setScrolled] = useState(false)
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState('')
  const [ink, setInk] = useState(false)

  useEffect(() => {
    const st = ScrollTrigger.create({
      start: 'top -60',
      onUpdate: (self) => setScrolled(self.scroll() > 60),
    })
    return () => st.kill()
  }, [])

  // The page descends into a deeper black around the dive; the chrome follows
  // so the pill never sits lighter than the world behind it. Only flips state
  // at the crossover, not every frame.
  useEffect(() => {
    let raf = 0
    const tick = () => {
      const want = scrollStore.theme > 0.5
      setInk((v) => (v === want ? v : want))
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [])

  // Light whichever section owns the middle of the viewport.
  useEffect(() => {
    const triggers = TRACKED.map((id) =>
      ScrollTrigger.create({
        trigger: `#${id}`,
        start: 'top center',
        end: 'bottom center',
        onToggle: (self) => {
          if (self.isActive) setActive(id === 'top' ? '' : id)
        },
      }),
    )
    return () => triggers.forEach((t) => t.kill())
  }, [])

  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : ''
    return () => {
      document.body.style.overflow = ''
    }
  }, [open])

  const go = (id: string) => {
    setOpen(false)
    const target = document.getElementById(id)
    if (!target) return
    setTimeout(() => curtainTo(target), open ? 240 : 0)
  }

  return (
    <>
      <header
        data-theme={ink ? 'ink' : undefined}
        className={`fixed inset-x-0 top-0 z-[70] flex justify-center transition-all duration-500 ${
          scrolled ? 'pt-3' : 'pt-5 sm:pt-7'
        }`}
      >
        <nav
          className={`flex items-center justify-between gap-6 transition-all duration-500 ${
            scrolled
              ? 'u-glass u-shadow-soft mx-4 w-auto max-w-[52rem] rounded-full px-5 py-2.5'
              : 'mx-5 w-full max-w-[80rem] px-2 py-2 sm:mx-8'
          }`}
        >
          <button
            onClick={() => curtainTo(0)}
            aria-label="habi — back to top"
            data-cursor-label="top"
          >
            <Logo />
          </button>

          <div className="hidden items-center gap-7 md:flex">
            {LINKS.map((l) => {
              const on = active === l.id
              return (
                <button
                  key={l.id}
                  onClick={() => go(l.id)}
                  data-cursor-label="go"
                  className={`group relative text-[0.92rem] font-medium transition-colors ${
                    on ? 'text-ink' : 'text-ink-soft hover:text-ink'
                  }`}
                >
                  {l.label}
                  <span
                    className={`absolute -bottom-1 left-0 h-[2px] rounded-full bg-iris transition-all duration-300 ${
                      on ? 'w-full' : 'w-0 group-hover:w-full'
                    }`}
                  />
                </button>
              )
            })}
          </div>

          <div className="flex items-center gap-3">
            <Magnetic strength={0.25} className="hidden md:inline-block">
              <button
                onClick={() => go('contact')}
                data-cursor-label="start"
                className={`rounded-full px-5 py-2.5 text-[0.88rem] font-medium transition-all duration-300 active:scale-95 ${
                  active === 'contact'
                    ? 'bg-ink text-bg shadow-lg shadow-ink/25'
                    : 'u-glass text-ink hover:bg-surface'
                }`}
              >
                start a project
              </button>
            </Magnetic>

            <button
              onClick={() => setOpen((v) => !v)}
              className="flex h-9 w-9 flex-col items-center justify-center gap-[5px] rounded-full md:hidden"
              aria-expanded={open}
              aria-label="Toggle menu"
            >
              <span
                className={`block h-[2px] w-4 rounded-full bg-ink transition-transform duration-300 ${
                  open ? 'translate-y-[3.5px] rotate-45' : ''
                }`}
              />
              <span
                className={`block h-[2px] w-4 rounded-full bg-ink transition-transform duration-300 ${
                  open ? '-translate-y-[3.5px] -rotate-45' : ''
                }`}
              />
            </button>
          </div>
        </nav>
      </header>

      {/* Mobile sheet — numbered, staggered, with the wordmark and a real address. */}
      <div
        data-theme={ink ? 'ink' : undefined}
        className={`fixed inset-0 z-[65] flex flex-col bg-bg/95 backdrop-blur-2xl transition-opacity duration-500 md:hidden ${
          open ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'
        }`}
      >
        <div className="flex items-center justify-between px-7 pt-7">
          <Logo />
          <span className="u-label text-iris">where to?</span>
        </div>

        <div className="flex flex-1 flex-col justify-center gap-0 px-7">
          {[...LINKS, { id: 'contact', label: 'contact' }].map((l, i) => (
            <button
              key={l.id}
              onClick={() => go(l.id)}
              className="group flex items-baseline gap-4 border-b border-line py-4 text-left"
              style={{
                transform: open ? 'none' : 'translateY(20px)',
                opacity: open ? 1 : 0,
                transition: `transform 550ms ${i * 55}ms cubic-bezier(.16,1,.3,1), opacity 550ms ${
                  i * 55
                }ms`,
              }}
            >
              <span className="u-label text-ink-faint tabular-nums">0{i + 1}</span>
              <span className="u-display text-[11vw] leading-none transition-colors group-hover:text-iris">
                {l.label}
              </span>
            </button>
          ))}
        </div>

        <div className="px-7 pb-9">
          <a href="mailto:hello@habi.studio" className="u-mono text-[1.05rem] text-ink-soft">
            hello@habi.studio
          </a>
        </div>
      </div>
    </>
  )
}
