import { useEffect, useRef } from 'react'
import { gsap } from 'gsap'
import { prefersReducedMotion } from '../lib/anim'

/**
 * Custom cursor — a weft-coloured ring that trails the pointer and swells over
 * anything interactive. Over an element carrying `data-cursor-label`, the ring
 * opens into a filled badge and speaks ("view", "open"), the way award-site
 * cursors narrate intent instead of just growing. The label is a sibling of the
 * scaled circle, so the text stays legible while the ring blooms.
 * Skipped entirely on touch and reduced-motion.
 */
export default function Cursor() {
  const dot = useRef<HTMLDivElement>(null)
  const root = useRef<HTMLDivElement>(null)
  const ring = useRef<HTMLDivElement>(null)
  const label = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    if (prefersReducedMotion()) return
    const fine = window.matchMedia('(pointer: fine)')
    if (!fine.matches) return

    const d = dot.current
    const rt = root.current
    const r = ring.current
    const l = label.current
    if (!d || !rt || !r || !l) return

    gsap.set([d, rt], { xPercent: -50, yPercent: -50, opacity: 0 })
    gsap.set(l, { opacity: 0, scale: 0.7 })

    // Root tracks with a weighted lag; dot snaps instantly for a thread-like feel.
    const rx = gsap.quickTo(rt, 'x', { duration: 0.42, ease: 'power3' })
    const ry = gsap.quickTo(rt, 'y', { duration: 0.42, ease: 'power3' })
    const dx = gsap.quickTo(d, 'x', { duration: 0.1, ease: 'power2' })
    const dy = gsap.quickTo(d, 'y', { duration: 0.1, ease: 'power2' })

    const onMove = (e: PointerEvent) => {
      rx(e.clientX)
      ry(e.clientY)
      dx(e.clientX)
      dy(e.clientY)
      gsap.to([d, rt], { opacity: 1, duration: 0.3, overwrite: 'auto' })
    }

    const onDown = () => gsap.to(r, { scale: 0.72, duration: 0.22, ease: 'power2.out' })
    const onUp = () => gsap.to(r, { scale: 1, duration: 0.42, ease: 'elastic.out(1,0.4)' })

    // Three states: idle ring → generic grow over clickable → labelled badge.
    let mode = ''
    const setMode = (next: string, text?: string) => {
      if (next === mode && next !== 'label') return
      mode = next
      if (next === 'label') {
        if (text !== undefined && text !== l.textContent) l.textContent = text
        gsap.to(r, {
          scale: 2.5,
          backgroundColor: 'rgba(240,241,250,0.96)',
          borderColor: 'rgba(240,241,250,0)',
          duration: 0.4,
          ease: 'power3.out',
        })
        gsap.to(l, { opacity: 1, scale: 1, duration: 0.3, ease: 'back.out(2)' })
        gsap.to(d, { scale: 0, duration: 0.25, ease: 'power2.out' })
      } else if (next === 'grow') {
        gsap.to(l, { opacity: 0, scale: 0.7, duration: 0.2, ease: 'power2.out' })
        gsap.to(r, {
          scale: 2.4,
          backgroundColor: 'rgba(240,241,250,0.10)',
          borderColor: 'rgba(240,241,250,0.55)',
          duration: 0.35,
          ease: 'power2.out',
        })
        gsap.to(d, { scale: 0, duration: 0.3, ease: 'power2.out' })
      } else {
        gsap.to(l, { opacity: 0, scale: 0.7, duration: 0.2, ease: 'power2.out' })
        gsap.to(r, {
          scale: 1,
          backgroundColor: 'rgba(240,241,250,0)',
          borderColor: 'rgba(240,241,250,0.55)',
          duration: 0.35,
          ease: 'power2.out',
        })
        gsap.to(d, { scale: 1, duration: 0.3, ease: 'power2.out' })
      }
    }

    const onOver = (e: MouseEvent) => {
      const t = e.target as HTMLElement
      const labelEl = t.closest<HTMLElement>('[data-cursor-label]')
      if (labelEl) {
        setMode('label', labelEl.getAttribute('data-cursor-label') || '')
        return
      }
      if (t.closest('a, button, [data-cursor="grow"]')) setMode('grow')
      else setMode('idle')
    }

    const onLeave = () => {
      mode = ''
      gsap.to([d, rt], { opacity: 0, duration: 0.3 })
      gsap.to(l, { opacity: 0, duration: 0.2 })
    }

    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('pointerdown', onDown)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('mouseover', onOver, { passive: true })
    document.documentElement.addEventListener('pointerleave', onLeave)

    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerdown', onDown)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('mouseover', onOver)
      document.documentElement.removeEventListener('pointerleave', onLeave)
    }
  }, [])

  return (
    <div className="pointer-events-none fixed inset-0 z-[90] hidden [@media(pointer:fine)]:block">
      {/* Moved wrapper; the circle scales inside it while the label stays put. */}
      <div ref={root} className="absolute top-0 left-0 flex h-8 w-8 items-center justify-center">
        <div
          ref={ring}
          className="absolute inset-0 rounded-full border border-iris/60"
        />
        <span
          ref={label}
          className="u-logo relative select-none text-[0.68rem] font-medium tracking-wide whitespace-nowrap text-bg"
        />
      </div>
      <div ref={dot} className="absolute top-0 left-0 h-1.5 w-1.5 rounded-full bg-iris" />
    </div>
  )
}
