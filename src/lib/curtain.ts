import { gsap } from 'gsap'
import { prefersReducedMotion } from './anim'
import { getLenis } from './useLenis'

/**
 * The woven page transition.
 *
 * Habi is a single page, but navigation should still feel like crossing a
 * threshold: ink threads sweep down over the viewport in a stagger, the scroll
 * position jumps while everything is hidden, then the threads lift away from
 * the bottom — the outgoing view unravels and the incoming one is revealed.
 * Same language as the loader's lift, so entry and navigation rhyme.
 *
 * The strips themselves live in <ThreadCurtain />; this module only drives them
 * so any component (nav, rail, footer, plain anchors) can request a transition.
 */

let strips: HTMLElement[] = []
let mark: HTMLElement | null = null
let busy = false

export function registerCurtain(wrap: HTMLElement | null, markEl: HTMLElement | null) {
  strips = wrap ? Array.from(wrap.querySelectorAll<HTMLElement>('[data-strip]')) : []
  mark = markEl
}

function resolveTarget(target: number | string | HTMLElement): number | null {
  if (typeof target === 'number') return Math.max(0, target)
  const el =
    typeof target === 'string'
      ? document.getElementById(target.replace(/^#/, ''))
      : target
  if (!el) return null
  return Math.max(0, el.getBoundingClientRect().top + window.scrollY - 20)
}

function jump(y: number) {
  const l = getLenis()
  if (l) l.scrollTo(y, { immediate: true })
  else window.scrollTo({ top: y, behavior: 'auto' })
}

/** Smoothly travel to a section id / element / absolute y, behind the curtain. */
export function curtainTo(target: number | string | HTMLElement) {
  const y = resolveTarget(target)
  if (y === null) return

  // No curtain for reduced motion, missing strips, or a transition in flight —
  // but the navigation itself must always still happen.
  if (prefersReducedMotion() || strips.length === 0 || busy) {
    const l = getLenis()
    if (l) l.scrollTo(y, { duration: prefersReducedMotion() ? 0 : 1.2 })
    else window.scrollTo({ top: y, behavior: prefersReducedMotion() ? 'auto' : 'smooth' })
    return
  }

  busy = true
  gsap.set(strips, { transformOrigin: '50% 0%', scaleY: 0 })
  if (mark) gsap.set(mark, { opacity: 0, scale: 0.92 })

  const tl = gsap.timeline({ onComplete: () => (busy = false) })
  tl.to(strips, { scaleY: 1, duration: 0.55, ease: 'power4.inOut', stagger: 0.028 })
  if (mark) tl.to(mark, { opacity: 1, scale: 1, duration: 0.3, ease: 'power2.out' }, '-=0.22')
  // Swap the world while it is fully hidden.
  tl.add(() => jump(y))
  tl.to({}, { duration: 0.16 })
  if (mark) tl.to(mark, { opacity: 0, scale: 0.94, duration: 0.22, ease: 'power2.in' })
  tl.add(() => gsap.set(strips, { transformOrigin: '50% 100%' }))
  tl.to(strips, { scaleY: 0, duration: 0.62, ease: 'power4.inOut', stagger: 0.028 }, '-=0.08')
}
