import { gsap } from 'gsap'

/**
 * The single source of truth the WebGL world reads every frame.
 *
 * Lusion-style sites feel continuous because the 3D scene and the DOM scroll
 * are driven by the SAME number. A gsap.ticker callback publishes progress,
 * velocity and a light/dark theme value here; Scene.tsx and Ambient.tsx
 * consume them in their own frames.
 *
 * Computed directly from scroll position against cached section geometry
 * (re-measured on load/resize/font-settle) — deterministic, no scrub tweens
 * to drift out of sync with layout.
 */
export const scrollStore = {
  /** 0..1 across the whole document */
  progress: 0,
  /** smoothed px/s — drives type warp and camera roll */
  velocity: 0,
  /** 0 = paper world, 1 = ink world (the work stairwell through the labs) */
  theme: 0,
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v))

let installed = false

export function installScrollStore() {
  if (installed) return
  installed = true
  // Readable from the verification harness and the console.
  ;(window as unknown as Record<string, unknown>).__habiStore = scrollStore

  let workTop = 0
  let labsBottom = 0
  let wardrobeBottom = 0
  let docMax = 1

  const measure = () => {
    const w = document.getElementById('work')
    if (w) workTop = w.getBoundingClientRect().top + window.scrollY
    const l = document.getElementById('labs')
    if (l) labsBottom = l.getBoundingClientRect().bottom + window.scrollY
    const wr = document.getElementById('wardrobe')
    if (wr) wardrobeBottom = wr.getBoundingClientRect().bottom + window.scrollY
    docMax = Math.max(1, document.documentElement.scrollHeight - window.innerHeight)
  }
  measure()

  let lastY = window.scrollY
  let lastT = 0

  gsap.ticker.add((time) => {
    const y = window.scrollY
    const vh = window.innerHeight
    const dt = lastT ? Math.min(0.1, Math.max(0.001, time - lastT)) : 0.016
    lastT = time

    scrollStore.progress = clamp01(y / docMax)
    const v = (y - lastY) / dt
    lastY = y
    scrollStore.velocity += (v - scrollStore.velocity) * 0.18

    // Ink arrives with the work stairwell (its top crossing 100%→58% of the
    // viewport) and holds through the labs band, releasing only as the wardrobe
    // bottom leaves. Additive glow cannot read on paper, so the whole descent
    // — stairwell, labs, dive, wardrobe — has to sit in the dark.
    const enter = clamp01((vh - (workTop - y)) / (vh * 0.42))
    const darkEnd = wardrobeBottom || labsBottom
    const leave = clamp01((vh * 0.55 - (darkEnd - y)) / (vh * 0.43))
    const target = enter * (1 - leave)
    scrollStore.theme += (target - scrollStore.theme) * Math.min(1, dt * 7)
  })

  // Webfont swaps and late layout move the sections; re-measure once settled.
  const refresh = () => measure()
  window.addEventListener('load', refresh)
  window.addEventListener('resize', refresh)
  if (document.fonts?.ready) void document.fonts.ready.then(refresh)
  window.setTimeout(refresh, 1500)
}
