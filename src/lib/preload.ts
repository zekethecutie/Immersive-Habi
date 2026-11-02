import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js'
import { quality } from './quality'

/**
 * Real preparation, not a fake progress bar.
 *
 * The intro is only allowed to lift once the whole site can actually be
 * walked: type is loaded, and every model any section touches — the intro's
 * grid, the dive's chain of places, the wardrobe — is fetched, Draco-decoded
 * and sitting in three's cache. Progress reported here is measured in bytes,
 * so the counter in the corner is telling the truth the entire time.
 *
 * Everything is prepared up front because the curtain is the one place a
 * visitor willingly waits. Nothing streams behind their back later.
 * (Saturn is the single exception: on the lite tier the dive draws a
 * procedural giant instead, so an 18MB ring system would be prepared for
 * nobody.)
 */

THREE.Cache.enabled = true

type Item = { url: string; bytes: number; stage: string }

/** In order of need, so the sooner-needed bytes are requested first. */
export const ASSETS: Item[] = [
  { url: '/models/gridlock.glb', bytes: 713_820, stage: 'raising the grid' },
  { url: '/models/bloody_bunny.glb', bytes: 210_896, stage: 'opening the dive' },
  { url: '/models/spirals.glb', bytes: 1_019_696, stage: 'opening the dive' },
  { url: '/models/errie.glb', bytes: 103_228, stage: 'opening the dive' },
  { url: '/models/backrooms.glb', bytes: 1_038_824, stage: 'opening the dive' },
  { url: '/models/moon.glb', bytes: 6_228_172, stage: 'opening the dive' },
  { url: '/models/sneakers.glb', bytes: 1_363_648, stage: 'dressing the room' },
  { url: '/models/groove_bags.glb', bytes: 17_127_772, stage: 'dressing the room' },
  { url: '/models/saturn.glb', bytes: 18_270_628, stage: 'ringing saturn' },
]

let gltf: GLTFLoader | null = null
function loader() {
  if (!gltf) {
    const draco = new DRACOLoader()
    draco.setDecoderPath('/draco/')
    gltf = new GLTFLoader()
    gltf.setDRACOLoader(draco)
  }
  return gltf
}

/** Resolves either way — a missing model must never trap the visitor behind the curtain. */
function load(url: string, onBytes?: (loaded: number, total: number) => void) {
  return new Promise<void>((resolve) => {
    loader().load(
      url,
      () => resolve(),
      (e) => onBytes?.(e.loaded, e.total || 0),
      () => resolve(),
    )
  })
}

const frames = (n: number) =>
  new Promise<void>((resolve) => {
    let left = n
    const step = () => (--left > 0 ? requestAnimationFrame(step) : resolve())
    requestAnimationFrame(step)
  })

export type Tick = (progress: number, stage: string) => void

/**
 * Prepare the entire site for entry. `progress` runs 0→1 and never goes
 * backwards: type is a slice of the wait, the models are the rest, weighted by
 * their real size on disk.
 */
export async function prepareAll(onTick: Tick): Promise<void> {
  const todo = ASSETS.filter((m) => quality.heavy || m.url !== '/models/saturn.glb')
  const bytes = todo.reduce((s, m) => s + m.bytes, 0)
  const frac = new Map<string, number>(todo.map((m) => [m.url, 0]))
  let fontsReady = false
  let stage = 'loading type'

  const report = () => {
    let loaded = 0
    for (const m of todo) loaded += (frac.get(m.url) ?? 0) * m.bytes
    const p = (fontsReady ? 0.12 : 0) + 0.88 * Math.min(1, loaded / bytes)
    onTick(p, stage)
  }

  const fontJob = (document.fonts?.ready ?? Promise.resolve()).then(() => {
    fontsReady = true
    report()
  })

  // Three at a time: enough to saturate a fast line, few enough that the
  // Draco decoder and the shader compiler behind the curtain keep breathing.
  const queue = [...todo]
  const workers = Array.from({ length: 3 }, async () => {
    for (;;) {
      const m = queue.shift()
      if (!m) return
      stage = m.stage
      report()
      await load(m.url, (l, t) => {
        frac.set(m.url, t ? Math.min(1, l / t) : Math.min(1, l / m.bytes))
        report()
      })
      frac.set(m.url, 1)
      report()
    }
  })

  await Promise.all([fontJob, ...workers])

  // Let the world behind the curtain finish compiling against real assets.
  stage = 'compiling shaders'
  report()
  await frames(4)
  stage = 'ready'
  onTick(1, stage)
}
