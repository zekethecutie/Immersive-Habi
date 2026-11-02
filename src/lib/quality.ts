/**
 * Adaptive graphics.
 *
 * One tier decides dpr, post-processing, star density and whether the heavy
 * flyby models stream in. Picked once on first visit and persisted; until a
 * choice exists, a bad framerate downgrades the session on its own so a weak
 * machine never sits through a slideshow.
 */

export type Tier = 'lite' | 'balanced' | 'cinematic'

const KEY = 'habi-quality'
const ORDER: Tier[] = ['lite', 'balanced', 'cinematic']

export const quality = {
  tier: 'cinematic' as Tier,
  /** True once a human chose — auto-tuning steps aside for explicit choices. */
  chosen: false,
  dpr: [1, 2] as [number, number],
  post: true,
  stars: 1600,
  heavy: true,
}

const TIERS: Record<Tier, Pick<typeof quality, 'dpr' | 'post' | 'stars' | 'heavy'>> = {
  cinematic: { dpr: [1, 2], post: true, stars: 1600, heavy: true },
  balanced: { dpr: [1, 1.5], post: true, stars: 1000, heavy: true },
  lite: { dpr: [0.75, 1], post: false, stars: 500, heavy: false },
}

export function storedTier(): Tier | null {
  if (typeof window === 'undefined') return null
  const v = window.localStorage.getItem(KEY)
  return v === 'lite' || v === 'balanced' || v === 'cinematic' ? v : null
}

export function applyTier(t: Tier, persist: boolean) {
  quality.tier = t
  Object.assign(quality, TIERS[t])
  if (persist) {
    quality.chosen = true
    window.localStorage.setItem(KEY, t)
  }
}

/** Session-only step down when measured framerate is poor. */
export function autoDowngrade() {
  if (quality.chosen) return
  const i = ORDER.indexOf(quality.tier)
  if (i > 0) applyTier(ORDER[i - 1], false)
}

if (typeof window !== 'undefined') {
  const stored = storedTier()
  quality.chosen = stored !== null
  applyTier(stored ?? 'cinematic', false)
}
