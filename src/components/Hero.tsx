import { useLayoutEffect, useRef } from 'react'
import { gsap } from 'gsap'
import { dur, prefersReducedMotion } from '../lib/anim'
import { Magnetic } from './Reveal'
import { Rule } from './FlowLines'

type Props = { ready: boolean }

const HEADLINE = [
  { text: 'most sites are', accent: false },
  { text: 'stamped out.', accent: false },
  { text: 'ours are woven.', accent: true },
]

const DISCIPLINES = ['design', 'development', 'motion', 'identity', 'art direction']

/**
 * Hero — the argument and the artifact in one screen.
 *
 * Lowercase display type carries the point of view; the woven knot sits beside
 * it as living proof that this studio builds in 3D. No metadata grids, no
 * label soup — just type, object, light, and one quiet invitation.
 */
export default function Hero({ ready }: Props) {
  const root = useRef<HTMLElement>(null)

  useLayoutEffect(() => {
    const el = root.current
    if (!el) return
    if (prefersReducedMotion()) return

    const ctx = gsap.context(() => {
      const lines = el.querySelectorAll<HTMLElement>('[data-line]')
      const lede = el.querySelector<HTMLElement>('[data-lede]')
      const cta = el.querySelectorAll<HTMLElement>('[data-cta]')
      const chip = el.querySelectorAll<HTMLElement>('[data-chip]')
      const cue = el.querySelector<HTMLElement>('[data-cue]')

      const tl = gsap.timeline({ paused: true })

      tl.fromTo(
        chip,
        { y: 14, opacity: 0 },
        { y: 0, opacity: 1, duration: dur.fast, ease: 'power3.out' },
      )
        .fromTo(
          lines,
          { yPercent: 108, opacity: 0, filter: 'blur(12px)' },
          {
            yPercent: 0,
            opacity: 1,
            filter: 'blur(0px)',
            duration: dur.slow * 1.15,
            ease: 'power4.out',
            stagger: 0.09,
            clearProps: 'filter',
          },
          '-=0.2',
        )
        .fromTo(
          lede,
          { y: 22, opacity: 0, filter: 'blur(8px)' },
          { y: 0, opacity: 1, filter: 'blur(0px)', duration: dur.base, ease: 'power3.out', clearProps: 'filter' },
          '-=0.9',
        )
        .fromTo(
          cta,
          { y: 16, opacity: 0 },
          { y: 0, opacity: 1, duration: dur.base, ease: 'back.out(1.6)', stagger: 0.08 },
          '-=0.6',
        )
        .fromTo(
          cue,
          { opacity: 0 },
          { opacity: 1, duration: 0.8, ease: 'power2.out' },
          '-=0.4',
        )

      if (ready) tl.play()

      // Depth: type and knot drift apart slightly as you leave the hero.
      gsap.to(el.querySelector('[data-copy]'), {
        yPercent: -10,
        opacity: 0.25,
        ease: 'none',
        scrollTrigger: { trigger: el, start: 'top top', end: 'bottom top', scrub: 0.6 },
      })
    }, el)

    return () => ctx.revert()
  }, [ready])

  return (
    <section
      ref={root}
      id="top"
      className="relative flex min-h-[100svh] flex-col justify-between overflow-hidden px-5 pt-24 pb-6 sm:px-8 sm:pt-28"
    >
      {/* The studio introduces itself: one quiet line, in the voice it uses
          everywhere else — not a label, a sentence. */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
        <span data-chip className="text-[0.95rem] font-medium text-ink-soft">
          habi — one studio for design, development, marketing & graphic design.
        </span>
      </div>

      <div className="relative z-10 grid flex-1 items-center gap-10 py-6 lg:grid-cols-12 lg:gap-6">
        {/* Copy */}
        <div data-copy className="lg:col-span-7">
          <h1 data-warp className="u-display text-hero">
            {HEADLINE.map((l) => (
              <span key={l.text} className="u-mask-line">
                <span data-line className={`block ${l.accent ? 'pt-1 text-ink' : 'text-ink-faint'}`}>
                  {l.accent ? (
                    <span className="relative inline-block">
                      {l.text}
                      <Rule
                        className="absolute -bottom-1 left-0 h-[2px] w-full bg-ink"
                        delay={0.75}
                      />
                    </span>
                  ) : (
                    l.text
                  )}
                </span>
              </span>
            ))}
          </h1>

          <p
            data-lede
            className="mt-7 max-w-[44ch] text-lede leading-[1.35] font-medium text-ink-soft text-pretty"
          >
            We are a young distributed collective. We design and build
            immersive digital experiences — considered, alive, and woven by
            hand. No templates. No stock. No sameness.
          </p>

          <div className="mt-9 flex flex-wrap items-center gap-4">
            <Magnetic strength={0.22}>
              <a
                href="#work"
                data-cta
                className="inline-flex items-center gap-2 rounded-full bg-ink px-7 py-4 text-[0.95rem] font-medium text-bg transition-all duration-300 hover:bg-ink-soft hover:shadow-xl hover:shadow-ink/20 active:scale-95"
              >
                see the work
                <span className="transition-transform duration-300 group-hover:translate-y-0.5">↓</span>
              </a>
            </Magnetic>
            <Magnetic strength={0.22}>
              <a
                href="#contact"
                data-cta
                className="u-glass inline-flex items-center rounded-full px-7 py-4 text-[0.95rem] font-medium text-ink transition-all duration-300 hover:bg-surface active:scale-95"
              >
                start a project
              </a>
            </Magnetic>
          </div>
        </div>

        {/* The knot lives in the global Scene now; this column just keeps the
            headline from drifting under it on wide screens. */}
        <div className="hidden lg:col-span-5 lg:block" aria-hidden />
      </div>

      {/* The intro's closing band: what we practise, and the way onward. */}
      <div data-cue className="relative z-10 flex flex-wrap items-end justify-between gap-6 pb-1">
        <ul className="flex flex-wrap items-center gap-x-3 gap-y-1">
          {DISCIPLINES.map((d, i) => (
            <li key={d} className="flex items-center gap-3">
              {i > 0 && <span aria-hidden className="h-1 w-1 rounded-full bg-ink-faint/50" />}
              <span className="text-[0.82rem] font-medium text-ink-soft">{d}</span>
            </li>
          ))}
        </ul>
        <div className="flex flex-col items-center gap-2">
          <span className="text-[0.72rem] font-medium tracking-[0.14em] text-ink-faint uppercase">
            scroll
          </span>
          <span className="block h-10 w-px overflow-hidden rounded-full bg-line">
            <span className="block h-1/2 w-px animate-[habi-cue_1.8s_ease-in-out_infinite] bg-iris" />
          </span>
        </div>
      </div>

      <style>{`
        @keyframes habi-cue {
          0% { transform: translateY(-100%); }
          100% { transform: translateY(200%); }
        }
      `}</style>
    </section>
  )
}
