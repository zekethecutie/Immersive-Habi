/**
 * ASMR for the intro — procedural, no files, no credits needed.
 *
 * Every sound is synthesised at schedule time from filtered noise and short
 * oscillators, because the build is made of hundreds of tiny landings and no
 * recorded sample library could sit that tightly on top of them. The voice is
 * deliberately dry and close: a band-passed noise click for the block itself,
 * a two-cycle square blip for its weight. Quantised to 28ms slots and capped
 * per slot so a sweep of 500 blocks reads as a crisp ratchet, not a wash.
 *
 * Browsers only allow audio after a gesture, so nothing here makes a sound
 * until `armAudio()` has run from a pointerdown/keydown. If the visitor never
 * touches anything before the build, the intro simply plays silent — the
 * animation never waits on sound.
 */

let ctx: AudioContext | null = null
let master: GainNode | null = null
let noise: AudioBuffer | null = null

export function armAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') void ctx.resume()
    return
  }
  const AC =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!AC) return
  ctx = new AC()
  const comp = ctx.createDynamicsCompressor()
  comp.threshold.value = -14
  comp.ratio.value = 8
  master = ctx.createGain()
  master.gain.value = 0.5
  master.connect(comp)
  comp.connect(ctx.destination)
  noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
  const d = noise.getChannelData(0)
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  if (ctx.state === 'suspended') void ctx.resume()
}

const ready = () => !!ctx && !!master && !!noise && ctx.state === 'running'

/** 28ms slots, max 3 voices per slot — the ratchet, not the wash. */
const slots = new Map<number, number>()
function slotOk(offset: number) {
  const k = Math.round(offset / 0.028)
  const c = slots.get(k) ?? 0
  if (c >= 3) return false
  slots.set(k, c + 1)
  return true
}

/** One block landing. `vel` 0..1 sets brightness and weight. */
export function tickAt(offset: number, vel = 0.5) {
  if (!ready() || !slotOk(offset)) return
  const t = ctx!.currentTime + Math.max(0, offset)

  const src = ctx!.createBufferSource()
  src.buffer = noise
  src.playbackRate.value = 0.9 + vel * 0.3
  const bp = ctx!.createBiquadFilter()
  bp.type = 'bandpass'
  bp.frequency.value = 1500 + vel * 2100
  bp.Q.value = 7
  const g = ctx!.createGain()
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(0.05 + vel * 0.11, t + 0.004)
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.055)
  src.connect(bp).connect(g).connect(master!)
  src.start(t, Math.random() * 0.5, 0.09)

  const osc = ctx!.createOscillator()
  osc.type = 'square'
  osc.frequency.value = 110 + vel * 90
  const og = ctx!.createGain()
  og.gain.setValueAtTime(0.0001, t)
  og.gain.exponentialRampToValueAtTime(0.028 + vel * 0.03, t + 0.003)
  og.gain.exponentialRampToValueAtTime(0.0001, t + 0.04)
  osc.connect(og).connect(master!)
  osc.start(t)
  osc.stop(t + 0.05)
}

/** The pixels letting go: a bright noise sweep up and out. */
export function sweepAt(offset: number, dur = 0.7) {
  if (!ready()) return
  const t = ctx!.currentTime + offset
  const src = ctx!.createBufferSource()
  src.buffer = noise
  src.loop = true
  const bp = ctx!.createBiquadFilter()
  bp.type = 'bandpass'
  bp.Q.value = 1.1
  bp.frequency.setValueAtTime(420, t)
  bp.frequency.exponentialRampToValueAtTime(4600, t + dur)
  const g = ctx!.createGain()
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(0.055, t + dur * 0.35)
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  src.connect(bp).connect(g).connect(master!)
  src.start(t)
  src.stop(t + dur + 0.05)
}

/** The knot taking the wordmark's place: a soft weighted thud. */
export function thudAt(offset: number) {
  if (!ready()) return
  const t = ctx!.currentTime + offset
  const osc = ctx!.createOscillator()
  osc.type = 'sine'
  osc.frequency.setValueAtTime(132, t)
  osc.frequency.exponentialRampToValueAtTime(44, t + 0.24)
  const g = ctx!.createGain()
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(0.34, t + 0.012)
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.34)
  osc.connect(g).connect(master!)
  osc.start(t)
  osc.stop(t + 0.4)

  const src = ctx!.createBufferSource()
  src.buffer = noise
  const lp = ctx!.createBiquadFilter()
  lp.type = 'lowpass'
  lp.frequency.value = 760
  const ng = ctx!.createGain()
  ng.gain.setValueAtTime(0.16, t)
  ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.09)
  src.connect(lp).connect(ng).connect(master!)
  src.start(t, 0.2, 0.12)
}

/** Five rising clicks while the knot strokes draw — the weave tightening. */
export function weaveAt(offset: number) {
  for (let i = 0; i < 5; i++) tickAt(offset + i * 0.095, 0.35 + i * 0.14)
}

/** The curtain leaving: air out of the room, and a sub dropping away. */
export function airAt(offset: number) {
  if (!ready()) return
  const t = ctx!.currentTime + offset
  const src = ctx!.createBufferSource()
  src.buffer = noise
  src.loop = true
  const lp = ctx!.createBiquadFilter()
  lp.type = 'lowpass'
  lp.frequency.setValueAtTime(2600, t)
  lp.frequency.exponentialRampToValueAtTime(160, t + 0.9)
  const g = ctx!.createGain()
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(0.075, t + 0.12)
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.95)
  src.connect(lp).connect(g).connect(master!)
  src.start(t)
  src.stop(t + 1.05)

  const osc = ctx!.createOscillator()
  osc.type = 'sine'
  osc.frequency.setValueAtTime(76, t)
  osc.frequency.exponentialRampToValueAtTime(28, t + 0.6)
  const og = ctx!.createGain()
  og.gain.setValueAtTime(0.0001, t)
  og.gain.exponentialRampToValueAtTime(0.16, t + 0.05)
  og.gain.exponentialRampToValueAtTime(0.0001, t + 0.7)
  osc.connect(og).connect(master!)
  osc.start(t)
  osc.stop(t + 0.8)
}
