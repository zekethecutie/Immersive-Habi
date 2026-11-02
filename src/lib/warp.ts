import { gsap } from 'gsap'
import { scrollStore } from './scrollStore'
import { prefersReducedMotion } from './anim'

/**
 * Velocity warp — type and tickers lean into the direction of travel and stretch
 * a whisper as the page accelerates, then settle. This is the physical cue that
 * makes fast flicks feel like the content has mass, the way iOS list headers
 * compress under a hard scroll.
 *
 * Elements opt in with `data-warp`. The effect is driven off scrollStore.velocity
 * on the shared gsap ticker so it stays in lockstep with the WebGL world.
 */

type Target = {
  skew: ReturnType<typeof gsap.quickTo>
  scale: ReturnType<typeof gsap.quickTo>
}

let targets: Target[] = []
let installed = false

function scan() {
  const els = Array.from(document.querySelectorAll<HTMLElement>('[data-warp]'))
  targets = els.map((el) => ({
    skew: gsap.quickTo(el, 'skewY', { duration: 0.55, ease: 'power3' }),
    scale: gsap.quickTo(el, 'scaleY', { duration: 0.65, ease: 'power3' }),
  }))
}

export function installWarp() {
  if (installed) return
  installed = true
  if (prefersReducedMotion()) return

  scan()

  // Late mounts (fonts settling, layout shifts) can move the tagged elements, so
  // re-scan at the same cadence the world re-measures its stops.
  const refresh = () => scan()
  window.addEventListener('load', refresh)
  window.addEventListener('resize', refresh)
  if (document.fonts?.ready) void document.fonts.ready.then(refresh)
  window.setTimeout(refresh, 1500)

  gsap.ticker.add(() => {
    const v = scrollStore.velocity
    // Cap the lean so a violent flick never breaks the type; a touch of vertical
    // stretch sells the momentum.
    const skew = Math.max(-6.5, Math.min(6.5, v * 0.0016))
    const scale = Math.max(0.972, Math.min(1.028, 1 + Math.abs(v) * 0.000012))
    for (const t of targets) {
      t.skew(skew)
      t.scale(scale)
    }
  })
}
