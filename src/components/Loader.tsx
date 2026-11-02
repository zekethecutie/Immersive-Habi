import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { prefersReducedMotion } from '../lib/anim'
import { applyTier, quality, storedTier, type Tier } from '../lib/quality'
import { prepareAll } from '../lib/preload'
import { rasterizeMark, KNOT_PATHS, KNOT_STROKE, KNOT_VIEWBOX } from '../lib/mark'
import { airAt, armAudio, sweepAt, thudAt, tickAt, weaveAt } from '../lib/sfx'

type Props = { onDone: () => void }

/**
 * The intro.
 *
 * Black page, white pixels, one truth: the counter in the corner is the site
 * actually arriving — type, then every model every section touches, measured
 * in bytes (lib/preload.ts). Nothing is staged until the count passes 10, so
 * the first thing the visitor sees built is built on top of real progress.
 *
 * The sequence: blocks sweep in and stand up as a coarse pixel "habi"; the
 * pixels let go and the same word resolves in the real display face, crisp
 * and anti-aliased; it holds for three seconds like a held breath; then the
 * word steps aside while the lanyard knot draws itself in three strokes and
 * the last pixels condense into it as dust; a bloom, and the curtain lifts.
 *
 * The grid block from the dive lives here now, turning slowly behind the
 * type in monochrome — the first object the site prepares, and the first it
 * shows you.
 *
 * Sound is synthesised, not sampled (lib/sfx.ts): a crisp tick per block
 * landing, scheduled on the same delays as the motion. Browsers gate audio
 * behind a gesture, so it arms on the first pointerdown/keydown and the intro
 * plays silent if nobody touches anything — the animation never waits on it.
 *
 * Nothing here is driven by requestAnimationFrame. At this exact moment the
 * WebGL world behind the curtain is compiling shaders, and on a slow machine
 * that starves rAF for seconds — a frame-driven intro would freeze mid-sweep
 * while the visitor stares at it. Every motion is a CSS transition on
 * transform/opacity/filter, so it plays on the compositor no matter how busy
 * the main thread is.
 */

const GRID = {
  cinematic: { cols: 64, rows: 28, scale: 7 },
  balanced: { cols: 60, rows: 26, scale: 6 },
  lite: { cols: 44, rows: 20, scale: 5 },
} as const

const BUILD_SWEEP = 2600
const BUILD_BLOCK = 640
const BUILD_TOTAL = BUILD_SWEEP + BUILD_BLOCK + 240
const RESOLVE_MS = 950
const HOLD_MS = 3000
const DRAW_MS = 1150
const MORPH_TOTAL = DRAW_MS + 320
const BLOOM_MS = 700
const LIFT_MS = 950
/** Never trap anyone behind the curtain because a model failed to arrive. */
const MAX_WAIT = 60000
/** The count the build is allowed to start at. */
const GATE = 10

type Block = {
  x: number
  y: number
  /** Offset to the block's slot in the knot, for the final condense. */
  dx: number
  dy: number
  paired: boolean
  jitter: number
  stepped: boolean
  delay: number
  mdelay: number
}

type Phase = 'choose' | 'idle' | 'build' | 'resolve' | 'hold' | 'morph' | 'exit'

/** Rasterise the wordmark onto the block grid by drawing it tiny and reading pixels. */
function sampleWordmark(cols: number, rows: number) {
  const cv = document.createElement('canvas')
  cv.width = cols
  cv.height = rows
  const ctx = cv.getContext('2d', { willReadFrequently: true })
  if (!ctx) return [] as { x: number; y: number }[]

  const face = "'General Sans', 'Satoshi', system-ui, sans-serif"
  let size = Math.round(rows * 0.94)
  ctx.font = `600 ${size}px ${face}`
  const fit = (cols * 0.9) / Math.max(1, ctx.measureText('habi').width)
  size = Math.max(6, Math.round(size * Math.min(1, fit)))
  ctx.font = `600 ${size}px ${face}`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = '#fff'
  ctx.fillText('habi', cols / 2, rows / 2 + rows * 0.02)

  const data = ctx.getImageData(0, 0, cols, rows).data
  const out: { x: number; y: number }[] = []
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      if (data[(y * cols + x) * 4 + 3] > 100) out.push({ x, y })
    }
  }
  return out
}

const knotScaleFor = (rows: number) => Math.max(10, Math.min(40, Math.round(rows * 0.68)))

function buildBlocks(cols: number, rows: number): Block[] {
  const word = sampleWordmark(cols, rows)
  const span = knotScaleFor(rows)
  const ox = Math.floor((cols - span) / 2)
  const oy = Math.floor((rows - span) / 2)
  const knot = rasterizeMark(span).map((m) => ({ x: m.x + ox, y: m.y + oy }))

  const cx = cols / 2
  const cy = rows / 2
  const free = new Set(word.map((_, i) => i))
  const pairs = new Map<number, (typeof knot)[number]>()

  // Each knot slot claims its nearest unclaimed wordmark block, so the final
  // condense flows inward instead of crossing itself.
  for (const k of knot) {
    let best = -1
    let bestD = Infinity
    for (const i of free) {
      const ddx = word[i].x - k.x
      const ddy = word[i].y - k.y
      const d = ddx * ddx + ddy * ddy
      if (d < bestD) {
        bestD = d
        best = i
      }
    }
    if (best < 0) break
    free.delete(best)
    pairs.set(best, k)
  }

  return word.map((w, i) => {
    const target = pairs.get(i)
    return {
      x: w.x,
      y: w.y,
      dx: target ? target.x - w.x : 0,
      dy: target ? target.y - w.y : 0,
      paired: !!target,
      jitter: Math.random(),
      stepped: Math.random() < 0.42,
      delay: w.x * (BUILD_SWEEP / cols) + w.y * 7 + Math.random() * 160,
      mdelay: Math.hypot(w.x - cx, w.y - cy) * 5 + Math.random() * 90,
    }
  })
}

/** Rolling digits — the count only ever travels forward, never snaps back. */
function Digit({ d }: { d: number }) {
  const off = useRef(0)
  const last = useRef(0)

  if (d !== last.current) {
    off.current += (d - last.current + 10) % 10
    last.current = d
  }

  return (
    <span className="relative block overflow-hidden" style={{ height: '1em', width: '0.62em' }}>
      <span
        className="absolute inset-x-0 top-0 flex flex-col"
        style={{
          transform: `translate3d(0, ${-off.current}em, 0)`,
          transition: 'transform 380ms cubic-bezier(.22,1,.36,1)',
        }}
      >
        {Array.from({ length: 130 }, (_, i) => (
          <span key={i} className="block h-[1em] text-center leading-[1em]">
            {i % 10}
          </span>
        ))}
      </span>
    </span>
  )
}

/** The grid block, monochrome, turning behind the type. First in, first shown. */
function IntroGrid() {
  const { scene } = useGLTF('/models/gridlock.glb', '/draco/')
  const group = useRef<THREE.Group>(null)

  const fitted = useMemo(() => {
    const root = scene.clone(true)
    const box = new THREE.Box3().setFromObject(root)
    const c = box.getCenter(new THREE.Vector3())
    const s = box.getSize(new THREE.Vector3())
    root.position.sub(c)
    const wrap = new THREE.Group()
    wrap.add(root)
    wrap.scale.setScalar(3.5 / Math.max(s.x, s.y, s.z))
    const mono = new THREE.MeshStandardMaterial({
      color: '#e9e9e9',
      roughness: 0.52,
      metalness: 0.08,
    })
    wrap.traverse((o) => {
      const m = o as THREE.Mesh
      if (m.isMesh) m.material = mono
    })
    return wrap
  }, [scene])

  useFrame((state, delta) => {
    const g = group.current
    if (!g) return
    g.rotation.y += delta * 0.12
    g.rotation.x = Math.sin(state.clock.elapsedTime * 0.22) * 0.08
  })

  return (
    <group ref={group}>
      <primitive object={fitted} />
    </group>
  )
}

const CHOICES: Tier[] = ['cinematic', 'balanced', 'lite']

export default function Loader({ onDone }: Props) {
  const root = useRef<HTMLDivElement>(null)
  const grid = GRID[quality.tier] ?? GRID.cinematic
  const knotScale = knotScaleFor(grid.rows)
  const [phase, setPhase] = useState<Phase>(storedTier() ? 'idle' : 'choose')
  const [blocks, setBlocks] = useState<Block[]>([])
  const [n, setN] = useState(0)
  const [stage, setStage] = useState('waking up')

  const phaseRef = useRef(phase)
  phaseRef.current = phase
  const buildDone = useRef(false)
  const prepDone = useRef(false)
  const started = useRef(false)
  const finished = useRef(false)
  const timers = useRef<number[]>([])

  const after = useCallback((ms: number, fn: () => void) => {
    timers.current.push(window.setTimeout(fn, ms))
  }, [])

  const advance = useCallback(() => {
    if (!buildDone.current || !prepDone.current || phaseRef.current !== 'build') return
    setPhase('resolve')
    sweepAt(0.05)
    after(RESOLVE_MS, () => setPhase('hold'))
    after(RESOLVE_MS + HOLD_MS, () => {
      setPhase('morph')
      thudAt(0)
      weaveAt(0.3)
    })
    after(RESOLVE_MS + HOLD_MS + MORPH_TOTAL, () => {
      setPhase('exit')
      airAt(0.15)
    })
    after(RESOLVE_MS + HOLD_MS + MORPH_TOTAL + BLOOM_MS + LIFT_MS, () => {
      if (finished.current) return
      finished.current = true
      onDone()
    })
  }, [after, onDone])

  /** Throw the weft. Only the counter is allowed to start this. */
  const begin = useCallback(() => {
    const made = buildBlocks(grid.cols, grid.rows)
    setBlocks(made)
    setPhase('build')
    for (const b of made) tickAt(b.delay / 1000 + 0.06, 0.22 + b.jitter * 0.6)
    after(BUILD_TOTAL, () => {
      buildDone.current = true
      advance()
    })
  }, [advance, after, grid.cols, grid.rows])

  useEffect(() => {
    if (prefersReducedMotion()) {
      onDone()
      return
    }

    const arm = () => armAudio()
    window.addEventListener('pointerdown', arm, { passive: true })
    window.addEventListener('keydown', arm)

    // Real preparation of the whole site, whether or not a tier is chosen yet.
    void prepareAll((p, s) => {
      setN((prev) => Math.max(prev, Math.round(p * 100)))
      setStage(s)
    }).then(() => {
      prepDone.current = true
      setN(100)
      advance()
    })

    after(MAX_WAIT, () => {
      prepDone.current = true
      setN(100)
      advance()
    })

    return () => {
      window.removeEventListener('pointerdown', arm)
      window.removeEventListener('keydown', arm)
      timers.current.forEach((t) => window.clearTimeout(t))
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // The gate: the build waits for the count, not the other way round.
  useEffect(() => {
    if (phase === 'idle' && n >= GATE && !started.current) {
      started.current = true
      begin()
    }
  }, [phase, n, begin])

  useEffect(() => {
    if (phase !== 'exit') return
    const t = window.setTimeout(() => {
      const el = root.current
      if (!el) return
      el.style.transition = `transform ${LIFT_MS}ms cubic-bezier(.76,0,.24,1)`
      el.style.transform = 'translate3d(0,-101%,0)'
    }, BLOOM_MS * 0.45)
    return () => window.clearTimeout(t)
  }, [phase])

  const pick = useCallback((t: Tier) => {
    applyTier(t, true)
    setPhase('idle')
  }, [])

  const cell = 'min(1.34vw, 11px)'
  const counterSize = 'clamp(2.5rem, 6.6vw, 4.4rem)'
  const shown = phase !== 'choose'
  const digits = [Math.floor(n / 100) % 10, Math.floor(n / 10) % 10, n % 10]
  const cx = grid.cols / 2
  const cy = grid.rows / 2

  const word =
    phase === 'resolve' || phase === 'hold'
      ? {
          o: 1,
          f: 'blur(0px)',
          s: 1,
          tr: `opacity ${Math.round(RESOLVE_MS * 0.75)}ms cubic-bezier(.22,1,.36,1) ${Math.round(
            RESOLVE_MS * 0.2,
          )}ms, filter ${Math.round(RESOLVE_MS * 0.9)}ms ease ${Math.round(
            RESOLVE_MS * 0.15,
          )}ms, transform ${RESOLVE_MS}ms cubic-bezier(.22,1,.36,1)`,
        }
      : phase === 'morph' || phase === 'exit'
        ? {
            o: 0,
            f: 'blur(10px)',
            s: 0.93,
            tr: 'opacity 560ms ease, filter 560ms ease, transform 620ms cubic-bezier(.55,0,1,.45)',
          }
        : { o: 0, f: 'blur(14px)', s: 1.04, tr: 'none' }

  const drawn = phase === 'morph' || phase === 'exit'

  if (import.meta.env.DEV) {
    ;(window as unknown as Record<string, unknown>).__habiPhase = phase
  }

  return (
    <div
      ref={root}
      className="fixed inset-0 z-[100] overflow-hidden bg-black text-white will-change-transform"
      style={{ transform: 'translate3d(0,0,0)' }}
    >
      {/* The first object the site prepared, turning behind the type. Mounted
          with the build, not before: a second GL context compiling shaders is
          the one thing that can starve the sweep it is meant to decorate. */}
      {(phase === 'build' || phase === 'resolve' || phase === 'hold' || phase === 'morph') &&
        quality.tier !== 'lite' && (
        <div className="pointer-events-none absolute inset-0 opacity-45">
          <Canvas
            dpr={[1, 1.5]}
            gl={{ alpha: true, antialias: true }}
            camera={{ position: [0, 0, 7.4], fov: 38 }}
          >
            <ambientLight intensity={0.55} />
            <directionalLight position={[4, 6, 8]} intensity={1.5} />
            <directionalLight position={[-6, -3, -4]} intensity={0.5} />
            <Suspense fallback={null}>
              <IntroGrid />
            </Suspense>
          </Canvas>
        </div>
      )}

      <div className="absolute inset-0 flex items-center justify-center">
        <div
          className="relative"
          style={{
            width: `calc(${cell} * ${grid.cols})`,
            height: `calc(${cell} * ${grid.rows})`,
          }}
          role="img"
          aria-label={shown ? 'habi' : undefined}
        >
          {shown &&
            blocks.map((b, i) => {
              let opacity = 0
              let scale = 0.12
              let tx = b.x
              let ty = b.y
              let delay = 0
              let dur = BUILD_BLOCK
              let ease = b.stepped ? 'steps(6, end)' : 'cubic-bezier(.3,1.28,.44,1)'

              if (phase === 'build') {
                opacity = 1
                scale = 1
                delay = b.delay
              } else if (phase === 'resolve' || phase === 'hold') {
                opacity = 0
                scale = 0.5
                delay = Math.hypot(b.x - cx, b.y - cy) * 3
                dur = 560
                ease = 'cubic-bezier(.5,0,.75,.4)'
              } else if (phase === 'morph') {
                if (b.paired) {
                  opacity = 0.5
                  scale = 0.42
                  tx = b.x + b.dx
                  ty = b.y + b.dy
                  delay = b.mdelay
                  dur = 820
                  ease = b.stepped ? 'steps(5, end)' : 'cubic-bezier(.34,1.4,.5,1)'
                } else {
                  opacity = 0
                  scale = 0.3
                  dur = 1
                }
              } else if (phase === 'exit') {
                opacity = 0
                scale = 0.1
                tx = b.x + b.dx
                ty = b.y + b.dy
                delay = b.jitter * 140
                dur = 480
                ease = 'cubic-bezier(.55,0,1,.45)'
              }

              return (
                <span
                  key={i}
                  className="absolute top-0 left-0 block"
                  style={{
                    width: cell,
                    height: cell,
                    background: '#ffffff',
                    opacity,
                    transform: `translate3d(calc(${cell} * ${tx}), calc(${cell} * ${ty}), 0) scale(${scale})`,
                    transition: `transform ${dur}ms ${ease} ${delay}ms, opacity ${Math.round(
                      dur * 0.75,
                    )}ms ease ${delay}ms`,
                    willChange: 'transform, opacity',
                  }}
                />
              )
            })}

          {/* The same word, in the real face, crisp. The pixels were a study. */}
          <span
            aria-hidden
            className="u-display absolute inset-0 flex items-center justify-center leading-none tracking-[-0.02em] text-white select-none"
            style={{
              fontSize: `calc(${cell} * ${grid.rows} * 0.84)`,
              opacity: word.o,
              filter: word.f,
              transform: `scale(${word.s})`,
              transition: word.tr,
            }}
          >
            habi
          </span>

          {/* The lanyard knot, drawing itself in three strokes. */}
          <svg
            viewBox={`0 0 ${KNOT_VIEWBOX} ${KNOT_VIEWBOX}`}
            aria-hidden
            className="absolute inset-0 m-auto"
            style={{
              width: `calc(${cell} * ${knotScale})`,
              height: `calc(${cell} * ${knotScale})`,
              opacity: drawn ? 1 : 0,
              transform: `scale(${drawn ? 1 : 1.12})`,
              transition: `opacity 320ms ease, transform ${DRAW_MS}ms cubic-bezier(.34,1.42,.46,1)`,
            }}
            fill="none"
          >
            {KNOT_PATHS.map((d, i) => (
              <path
                key={i}
                d={d}
                pathLength={1}
                stroke="#ffffff"
                strokeWidth={KNOT_STROKE}
                strokeLinejoin="miter"
                strokeLinecap="butt"
                strokeDasharray="1"
                strokeDashoffset={drawn ? 0 : 1}
                style={{
                  transition: `stroke-dashoffset ${Math.round(DRAW_MS * 0.82)}ms cubic-bezier(.65,0,.35,1) ${
                    i * 150
                  }ms`,
                }}
              />
            ))}
          </svg>

          {phase === 'exit' && (
            <span
              aria-hidden
              className="absolute inset-0 m-auto block rounded-full"
              style={{
                width: `calc(${cell} * ${knotScale} * 1.7)`,
                height: `calc(${cell} * ${knotScale} * 1.7)`,
                background: 'radial-gradient(circle, rgba(255,255,255,0.5), transparent 62%)',
                animation: `habi-bloom ${BLOOM_MS}ms cubic-bezier(.22,1,.36,1) both`,
              }}
            />
          )}
        </div>
      </div>

      {phase === 'choose' && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-8 px-6">
          <span className="u-mono text-[0.8rem] tracking-[0.22em] text-white/45">
            how should it run?
          </span>
          <div className="flex flex-wrap items-center justify-center gap-3">
            {CHOICES.map((t) => (
              <button
                key={t}
                onClick={() => pick(t)}
                className="u-mono rounded-full border border-white/25 px-6 py-3 text-[0.88rem] text-white/85 transition-all duration-300 hover:-translate-y-0.5 hover:border-white hover:bg-white hover:text-black"
              >
                {t}
              </button>
            ))}
          </div>
          <span className="u-mono max-w-[36ch] text-center text-[0.72rem] leading-relaxed text-white/30">
            cinematic keeps every effect · lite trades them for speed
          </span>
        </div>
      )}

      {/* The corner counter: a hairline that fills, and rolling digits. */}
      <div className="pointer-events-none absolute bottom-6 left-6 flex items-end gap-4 sm:bottom-9 sm:left-9">
        <span
          aria-hidden
          className="relative block w-px overflow-hidden bg-white/15"
          style={{ height: `calc(${counterSize} * 0.84)` }}
        >
          <span
            className="absolute inset-x-0 bottom-0 block bg-white/80"
            style={{ height: `${n}%`, transition: 'height 320ms cubic-bezier(.22,1,.36,1)' }}
          />
        </span>
        <span
          aria-hidden
          className="u-display flex items-start leading-none tabular-nums"
          style={{ fontSize: counterSize }}
        >
          {digits.map((d, i) => (
            <Digit key={i} d={d} />
          ))}
          <span className="mt-[0.2em] ml-[0.12em] text-[0.3em] leading-none text-white/40">%</span>
        </span>
      </div>

      <div className="pointer-events-none absolute right-6 bottom-7 flex max-w-[48vw] flex-col items-end gap-2 sm:right-9 sm:bottom-10">
        <span
          key={stage}
          className="u-mono animate-[habi-fade_520ms_ease_both] text-right text-[0.76rem] tracking-[0.16em] text-white/45"
        >
          {stage}
        </span>
        <span className="u-mono text-[0.66rem] tracking-[0.16em] text-white/20">
          preparing the studio
        </span>
      </div>

      <span className="sr-only" role="status" aria-live="polite">
        loading habi — {n}%
      </span>

      <style>{`
        @keyframes habi-bloom {
          0% { opacity: 0; transform: scale(0.6); }
          40% { opacity: 0.85; }
          100% { opacity: 0; transform: scale(1.5); }
        }
      `}</style>
    </div>
  )
}
