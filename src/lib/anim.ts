import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { SplitText } from 'gsap/SplitText'

// GSAP is fully free as of the Webflow acquisition (April 2025), SplitText included.
gsap.registerPlugin(ScrollTrigger, SplitText)

/** Honours the OS "reduce motion" setting so we never fight a user's accessibility choice. */
export const prefersReducedMotion = (): boolean =>
  typeof window !== 'undefined' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** Shared easing vocabulary — keeps motion feeling like one system, not ten libraries. */
export const ease = {
  // Heavy, confident settle. The studio's default.
  out: 'power4.out',
  // For elements travelling a long distance.
  outExpo: 'expo.out',
  // Slow, weighted entry.
  inOut: 'power3.inOut',
  // Snappy, for micro-interactions.
  snap: 'power2.out',
} as const

/** Default timing for the whole site. */
export const dur = {
  fast: 0.5,
  base: 0.9,
  slow: 1.4,
} as const

/**
 * Reads the palette straight off the CSS custom properties so canvas work and
 * Tailwind classes can never drift apart.
 */
export function token(name: string): string {
  if (typeof window === 'undefined') return '#000'
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim()
}
