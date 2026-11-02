import { useLayoutEffect, useRef, type ReactNode } from 'react'
import { gsap } from 'gsap'
import { SplitText } from 'gsap/SplitText'
import { dur, prefersReducedMotion } from '../lib/anim'

type LinesProps = {
  children: string
  className?: string
  stagger?: number
  delay?: number
  scroll?: boolean
}

/**
 * Line-mask reveal with a blur clearing as each line rises — the iOS-adjacent
 * "focus pulls in" feel rather than a plain slide.
 */
export function RevealLines({
  children,
  className = '',
  stagger = 0.08,
  delay = 0,
  scroll = true,
}: LinesProps) {
  const ref = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return

    if (prefersReducedMotion()) {
      el.textContent = children
      return
    }

    const split = new SplitText(el, { type: 'lines', linesClass: 'u-mask-line', autoSplit: true })

    const lines = split.lines.map((line) => {
      const inner = document.createElement('span')
      while (line.firstChild) inner.appendChild(line.firstChild)
      line.appendChild(inner)
      return inner
    })

    const ctx = gsap.context(() => {
      gsap.from(lines, {
        yPercent: 108,
        opacity: 0,
        filter: 'blur(10px)',
        duration: dur.slow,
        ease: 'power4.out',
        stagger,
        delay,
        clearProps: 'filter',
        ...(scroll
          ? { scrollTrigger: { trigger: el, start: 'top 88%', once: true } }
          : {}),
      })
    }, el)

    return () => {
      ctx.revert()
      split.revert()
    }
  }, [children, stagger, delay, scroll])

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  )
}

type UpProps = {
  children: ReactNode
  className?: string
  delay?: number
  y?: number
  once?: boolean
}

/**
 * Spring reveal — scale up from slightly small with a blur that clears and a
 * touch of overshoot. This is the motion language of current product films:
 * elements arrive with weight and settle, they don't just fade.
 */
export function RevealUp({ children, className = '', delay = 0, y = 26, once = true }: UpProps) {
  const ref = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    if (prefersReducedMotion()) return

    const ctx = gsap.context(() => {
      gsap.from(el, {
        y,
        scale: 0.955,
        opacity: 0,
        filter: 'blur(8px)',
        duration: dur.base * 1.15,
        ease: 'back.out(1.5)',
        delay,
        clearProps: 'filter',
        scrollTrigger: { trigger: el, start: 'top 92%', once },
      })
    }, el)

    return () => ctx.revert()
  }, [delay, y, once])

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  )
}

type MagneticProps = {
  children: ReactNode
  className?: string
  /** How strongly the element follows the cursor. */
  strength?: number
}

/**
 * Magnetic hover — the element leans toward the pointer and springs back.
 * A small touch that reads as "expensive" on buttons and chips.
 */
export function Magnetic({ children, className = '', strength = 0.32 }: MagneticProps) {
  const ref = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    if (prefersReducedMotion()) return
    if (!window.matchMedia('(pointer: fine)').matches) return

    const xTo = gsap.quickTo(el, 'x', { duration: 0.5, ease: 'elastic.out(1, 0.4)' })
    const yTo = gsap.quickTo(el, 'y', { duration: 0.5, ease: 'elastic.out(1, 0.4)' })

    const onMove = (e: MouseEvent) => {
      const r = el.getBoundingClientRect()
      xTo((e.clientX - (r.left + r.width / 2)) * strength)
      yTo((e.clientY - (r.top + r.height / 2)) * strength)
    }
    const onLeave = () => {
      xTo(0)
      yTo(0)
    }

    el.addEventListener('pointermove', onMove)
    el.addEventListener('pointerleave', onLeave)
    return () => {
      el.removeEventListener('pointermove', onMove)
      el.removeEventListener('pointerleave', onLeave)
    }
  }, [strength])

  return (
    <div ref={ref} className={`inline-block ${className}`}>
      {children}
    </div>
  )
}
