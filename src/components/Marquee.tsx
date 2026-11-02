import { useLayoutEffect, useRef, type ReactNode } from 'react'
import { gsap } from 'gsap'
import { prefersReducedMotion } from '../lib/anim'

type Props = {
  /** Seconds per full loop. Lower is faster. */
  speed?: number
  reverse?: boolean
  children: ReactNode
  className?: string
  /** Separator rendered between repeated items. */
  separator?: string
}

/**
 * Endless marquee — a duplicated track animated by xPercent so it loops with no
 * visible seam. Used as the studio's ticker voice between sections.
 */
export default function Marquee({
  speed = 26,
  reverse = false,
  children,
  className = '',
  separator = '✳',
}: Props) {
  const track = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const el = track.current
    if (!el || prefersReducedMotion()) return

    const ctx = gsap.context(() => {
      // Set the start BEFORE creating the tween — otherwise a reversed marquee
      // tweens from 0 to 0 and never moves.
      gsap.set(el, { xPercent: reverse ? -50 : 0 })

      gsap.to(el, {
        xPercent: reverse ? 0 : -50,
        duration: speed,
        ease: 'none',
        repeat: -1,
      })

      // Speed the ticker up while the pointer is down for a bit of play.
      const tween = gsap.to(el, { timeScale: 3, duration: 0.4, paused: true })
      const enter = () => tween.play()
      const leave = () => tween.reverse()
      el.parentElement?.addEventListener('pointerenter', enter)
      el.parentElement?.addEventListener('pointerleave', leave)
    }, el)

    return () => ctx.revert()
  }, [speed, reverse])

  return (
    <div data-warp className={`relative flex overflow-hidden ${className}`}>
      <div ref={track} className="flex w-max shrink-0 items-center">
        {/* Two identical halves; the loop hides the join. */}
        {[0, 1].map((half) => (
          <span key={half} className="flex items-center" aria-hidden={half === 1}>
            {children}
            <span className="mx-6 text-iris sm:mx-10" aria-hidden>
              {separator}
            </span>
          </span>
        ))}
      </div>
    </div>
  )
}
