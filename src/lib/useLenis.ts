import { useEffect } from 'react'
import Lenis from 'lenis'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { prefersReducedMotion } from './anim'

/**
 * Module-scoped rather than hung off `window`, because the Lenis package
 * already declares its own `window.lenis` debug global with an incompatible
 * shape — augmenting it again is a type collision.
 */
let instance: Lenis | null = null

/** Current smooth-scroll instance, or null when disabled/reduced-motion. */
export const getLenis = () => instance

/**
 * Wires Lenis to the GSAP ticker so scroll-driven animation and smooth scroll
 * share one clock. Without this, ScrollTrigger positions drift out of sync
 * with the eased scroll position and reveals fire late.
 */
export function useLenis(enabled = true) {
  useEffect(() => {
    if (!enabled || prefersReducedMotion()) return

    const lenis = new Lenis({
      duration: 1.15,
      // Slightly weighty feel — reads as "considered" rather than "floaty".
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      wheelMultiplier: 0.95,
      touchMultiplier: 1.4,
    })
    instance = lenis

    lenis.on('scroll', ScrollTrigger.update)

    const raf = (time: number) => lenis.raf(time * 1000)
    gsap.ticker.add(raf)
    gsap.ticker.lagSmoothing(0)

    return () => {
      gsap.ticker.remove(raf)
      lenis.destroy()
      instance = null
    }
  }, [enabled])
}
