import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { prefersReducedMotion } from '../lib/anim'
import { RevealLines } from './Reveal'

gsap.registerPlugin(ScrollTrigger)

/**
 * The wardrobe.
 *
 * A rail of real product models on lit pedestals — sneakers and the groove
 * bags — turning slowly under their own lights. The bags ship as one scene,
 * so they are clustered by proximity at load and each cluster becomes its
 * own piece on its own pedestal.
 *
 * Hover a piece and it leans toward you and warms up. This is the ecommerce
 * proof: a store shelf that never needed a photograph.
 */

const ward = { p: 0, px: 0, py: 0, hover: -1, spread: 2.5 }
if (typeof window !== 'undefined') {
  ;(window as unknown as Record<string, unknown>).__habiWard = ward
}

const PEDESTAL_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const PEDESTAL_FRAG = /* glsl */ `
  uniform float uTime;
  uniform float uHover;
  uniform vec3 uTint;
  varying vec2 vUv;
  void main() {
    float ring = length(vUv - 0.5) * 2.0;
    float edge = smoothstep(0.84, 0.96, ring) * (1.0 - smoothstep(0.96, 1.0, ring));
    float pool = (1.0 - smoothstep(0.0, 1.0, ring)) * 0.055;
    float pulse = 0.5 + 0.5 * sin(uTime * 1.6 + ring * 5.0);
    // Additive over the page backdrop: light in RGB, zero in alpha.
    vec3 col = uTint * (edge * (0.5 + uHover * 0.6) + pool + pulse * 0.02);
    gl_FragColor = vec4(col, 0.0);
  }
`

function Pedestal({ tint, index }: { tint: string; index: number }) {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: PEDESTAL_VERT,
        fragmentShader: PEDESTAL_FRAG,
        uniforms: {
          uTime: { value: 0 },
          uHover: { value: 0 },
          uTint: { value: new THREE.Color(tint) },
        },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        premultipliedAlpha: true,
        side: THREE.DoubleSide,
      }),
    [tint],
  )
  const disc = useRef<THREE.Mesh>(null)
  useEffect(() => () => mat.dispose(), [mat])

  useFrame((state, delta) => {
    mat.uniforms.uTime.value = state.clock.elapsedTime
    mat.uniforms.uHover.value +=
      ((ward.hover === index ? 1 : 0) - mat.uniforms.uHover.value) * Math.min(1, delta * 6)
    // The pools shrink with the rail on narrow screens so they never merge.
    const d = disc.current
    if (d) {
      const s = d.scale.x + (ward.spread / 2.5 - d.scale.x) * Math.min(1, delta * 3)
      d.scale.setScalar(s)
    }
  })

  return (
    <mesh
      ref={disc}
      rotation={[-Math.PI / 2, 0, 0]}
      position={[0, -0.85, 0]}
      material={mat}
    >
      <circleGeometry args={[0.98, 64]} />
    </mesh>
  )
}

/** Centre, fit and return a clone of a loaded scene. */
function fit(scene: THREE.Object3D, size: number): THREE.Group {
  const root = scene.clone(true)
  const box = new THREE.Box3().setFromObject(root)
  const c = box.getCenter(new THREE.Vector3())
  const s = box.getSize(new THREE.Vector3())
  root.position.sub(c)
  const wrap = new THREE.Group()
  wrap.add(root)
  wrap.scale.setScalar(size / Math.max(s.x, s.y, s.z))
  return wrap
}

/** Split a multi-product scene into proximity clusters. */
function cluster(scene: THREE.Object3D, maxGroups: number): THREE.Group[] {
  const boxes: { box: THREE.Box3; mesh: THREE.Object3D }[] = []
  scene.updateWorldMatrix(true, true)
  scene.traverse((o) => {
    const mesh = o as THREE.Mesh
    if (!mesh.isMesh) return
    mesh.updateWorldMatrix(true, false)
    const b = new THREE.Box3().setFromObject(mesh)
    if (b.isEmpty()) return
    boxes.push({ box: b, mesh: o })
  })
  if (!boxes.length) return []
  const whole = new THREE.Box3()
  for (const b of boxes) whole.union(b.box)
  const span = whole.getSize(new THREE.Vector3()).length()
  const threshold = span * 0.16

  const parent = boxes.map((_, i) => i)
  const find = (i: number): number => (parent[i] === i ? i : (parent[i] = find(parent[i])))
  const center = (i: number) => boxes[i].box.getCenter(new THREE.Vector3())
  for (let i = 0; i < boxes.length; i++) {
    for (let j = i + 1; j < boxes.length; j++) {
      if (center(i).distanceTo(center(j)) < threshold) parent[find(i)] = find(j)
    }
  }
  const groups = new Map<number, THREE.Object3D[]>()
  boxes.forEach((b, i) => {
    const r = find(i)
    if (!groups.has(r)) groups.set(r, [])
    groups.get(r)!.push(b.mesh)
  })

  return [...groups.values()]
    .sort((a, b) => b.length - a.length)
    .slice(0, maxGroups)
    .map((meshes) => {
      const g = new THREE.Group()
      for (const m of meshes) {
        // Re-parent keeping world transform.
        const clone = m.clone(false)
        m.parent?.updateWorldMatrix(true, false)
        clone.applyMatrix4(m.matrixWorld)
        g.add(clone)
      }
      const box = new THREE.Box3().setFromObject(g)
      const c = box.getCenter(new THREE.Vector3())
      const s = box.getSize(new THREE.Vector3())
      g.position.sub(c)
      const wrap = new THREE.Group()
      wrap.add(g)
      wrap.scale.setScalar(1.5 / Math.max(s.x, s.y, s.z))
      return wrap
    })
}

/** The loaded models for one slot. Suspends on its own so a slow bag never
 *  blanks the whole room — its pedestal and hover stay live meanwhile. */
function Model({ url, pick }: { url: string; pick?: (scene: THREE.Object3D) => THREE.Group[] }) {
  const { scene } = useGLTF(url, '/draco/')
  // `pick` must stay referentially stable — an inline closure here would
  // re-run the clustering pass and re-mount the models on every parent render.
  const pieces = useMemo(() => (pick ? pick(scene) : [fit(scene, 1.5)]), [scene, pick])
  return (
    <>
      {pieces.map((p, i) => (
        <primitive key={i} object={p} />
      ))}
    </>
  )
}

function Piece({
  url,
  index,
  tint,
  pick,
}: {
  url: string
  index: number
  tint: string
  pick?: (scene: THREE.Object3D) => THREE.Group[]
}) {
  const group = useRef<THREE.Group>(null)
  const reduced = prefersReducedMotion()

  useFrame((state, delta) => {
    const g = group.current
    if (!g) return
    const t = reduced ? 0 : state.clock.elapsedTime
    const hovered = ward.hover === index
    g.rotation.y += delta * (hovered ? 0.9 : 0.22)
    // Lift and lean toward the pointer when hovered.
    const lift = hovered ? 0.16 : 0
    g.position.y += (lift + Math.sin(t * 0.9 + index * 2.1) * 0.04 - g.position.y) * Math.min(1, delta * 6)
    const scale = hovered ? 1.06 : 1
    g.scale.setScalar(g.scale.x + (scale - g.scale.x) * Math.min(1, delta * 6))
  })

  return (
    <group
      ref={group}
      onPointerOver={(e) => {
        e.stopPropagation()
        ward.hover = index
        document.body.style.cursor = 'pointer'
      }}
      onPointerOut={() => {
        if (ward.hover === index) ward.hover = -1
        document.body.style.cursor = ''
      }}
    >
      <Suspense fallback={null}>
        <Model url={url} pick={pick} />
      </Suspense>
      <Pedestal tint={tint} index={index} />
    </group>
  )
}

/** The bags ship as one scene: largest cluster is the tote, next is the mini. */
function pickTote(scene: THREE.Object3D): THREE.Group[] {
  const c = cluster(scene, 1)
  return c.length ? c : [fit(scene, 1.5)]
}

function pickMini(scene: THREE.Object3D): THREE.Group[] {
  const c = cluster(scene, 2)
  return c.length > 1 ? [c[1]] : [fit(scene, 1.5)]
}

/** Keep all three pedestals in frame on any aspect ratio. */
function Framing() {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera
  const size = useThree((s) => s.size)

  useEffect(() => {
    const aspect = size.width / size.height
    const narrow = aspect < 0.95
    const fov = narrow ? 52 : 40
    const spread = narrow ? 1.3 : 2.5
    const edge = narrow ? 0.75 : 1.0
    camera.fov = fov
    camera.updateProjectionMatrix()
    const half = Math.tan((fov * Math.PI) / 360)
    const dist = THREE.MathUtils.clamp((spread + edge) / (half * Math.min(aspect, 1.9)), 5.6, 13)
    camera.position.set(0, 0.5, dist)
    camera.lookAt(0, -0.1, 0)
    ward.spread = spread
  }, [camera, size])

  return null
}

const SLOTS = [-1, 0, 1]
const SLOT_Z = [0, 0.4, 0]

function Rail() {
  const group = useRef<THREE.Group>(null)
  const slots = [useRef<THREE.Group>(null), useRef<THREE.Group>(null), useRef<THREE.Group>(null)]

  useFrame((_, delta) => {
    const g = group.current
    if (!g) return
    const k = Math.min(1, delta * 3)
    g.rotation.y += (ward.px * 0.1 - g.rotation.y) * k
    g.position.y += (ward.py * 0.08 - g.position.y) * k
    // On narrow screens the three pedestals would overlap side by side, so
    // the outer two drop back and shrink — a row with depth, not a pile.
    const narrow = ward.spread < 2
    slots.forEach((s, i) => {
      const el = s.current
      if (!el) return
      el.position.x += (SLOTS[i] * ward.spread - el.position.x) * k
      el.position.z += ((narrow ? SLOT_Z[i] - 1.15 : SLOT_Z[i]) - el.position.z) * k
      const sc = narrow && i !== 1 ? 0.8 : 1
      el.scale.setScalar(el.scale.x + (sc - el.scale.x) * k)
    })
  })

  return (
    <group ref={group}>
      <group ref={slots[0]} position={[-2.5, 0, 0]}>
        <Piece url="/models/sneakers.glb" index={0} tint="#c2c3cf" />
      </group>
      <group ref={slots[1]} position={[0, 0, 0.4]}>
        <Piece url="/models/groove_bags.glb" index={1} tint="#d8d9e2" pick={pickTote} />
      </group>
      <group ref={slots[2]} position={[2.5, 0, 0]}>
        <Piece url="/models/groove_bags.glb" index={2} tint="#a9a9b4" pick={pickMini} />
      </group>
    </group>
  )
}

const LABELS = [
  { name: 'runner 01', price: '$96' },
  { name: 'groove tote', price: '$74' },
  { name: 'groove mini', price: '$58' },
]

export default function Wardrobe() {
  const root = useRef<HTMLElement>(null)
  const copy = useRef<HTMLDivElement>(null)
  const [live, setLive] = useState(false)
  const preloaded = useRef(false)

  useEffect(() => {
    const el = root.current
    if (!el) return
    const ctx = gsap.context(() => {
      const st = ScrollTrigger.create({
        trigger: el,
        start: 'top bottom',
        end: 'bottom top',
        onUpdate: (self) => {
          const vh = window.innerHeight
          const a = self.start + vh
          const b = self.end - vh
          ward.p = Math.max(0, Math.min(1, (self.scroll() - a) / (b - a)))
        },
        onToggle: (self) => {
          setLive(self.isActive)
          // The bags are heavy — start fetching the moment the room is near,
          // not on page load.
          if (self.isActive && !preloaded.current) {
            preloaded.current = true
            useGLTF.preload('/models/groove_bags.glb', '/draco/')
            useGLTF.preload('/models/sneakers.glb', '/draco/')
          }
        },
      })
      setLive(st.isActive)
      return () => st.kill()
    }, el)
    return () => ctx.revert()
  }, [])

  useEffect(() => {
    const move = (e: PointerEvent) => {
      ward.px = (e.clientX / window.innerWidth) * 2 - 1
      ward.py = -((e.clientY / window.innerHeight) * 2 - 1)
    }
    window.addEventListener('pointermove', move, { passive: true })
    return () => window.removeEventListener('pointermove', move)
  }, [])

  useEffect(() => {
    let raf = 0
    const tick = () => {
      if (copy.current) {
        const o = 1 - THREE.MathUtils.smoothstep(ward.p, 0.72, 0.95)
        copy.current.style.opacity = String(o)
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [])

  return (
    <section ref={root} id="wardrobe" className="relative h-[260svh]">
      <div className="sticky top-0 h-[100svh] overflow-hidden bg-bg">
        <div className="absolute inset-0">
          {live && (
            <Canvas
              camera={{ position: [0, 0.5, 6.4], fov: 40 }}
              gl={{ antialias: true, alpha: false, powerPreference: 'high-performance' }}
              dpr={[1, 1.5]}
            >
              <color attach="background" args={['#0a0a0c']} />
              <Framing />
              <ambientLight intensity={0.75} />
              <directionalLight position={[3, 6, 4]} intensity={1.7} color="#f0f1fa" />
              <directionalLight position={[0, 1.5, 7]} intensity={0.8} color="#ffffff" />
              <directionalLight position={[-2, 4, -7]} intensity={1.5} color="#c2c3cf" />
              <directionalLight position={[-5, 2, -3]} intensity={0.7} color="#a9a9b4" />
              <pointLight position={[0, -1.2, 2.6]} intensity={7} distance={10} color="#8f909b" />
              <Suspense fallback={null}>
                <Rail />
              </Suspense>
            </Canvas>
          )}
        </div>

        <div
          ref={copy}
          className="pointer-events-none relative z-10 flex h-full flex-col justify-between px-5 pt-24 pb-7 sm:px-8 sm:pt-28 sm:pb-10"
        >
          <div>
            <span className="u-label text-white/45">05 · commerce, staged</span>
            <div className="mt-5 max-w-[34rem] sm:mt-7">
              <RevealLines
                className="u-display text-[clamp(2rem,5vw,4rem)] leading-[0.96] text-white"
                stagger={0.1}
              >
                your product, centre stage.
              </RevealLines>
              <RevealLines
                className="mt-3 u-display text-[clamp(1rem,2vw,1.45rem)] leading-[1.1] text-white/50"
                stagger={0.14}
              >
                real-time commerce scenes — lit, staged and shippable for any store.
              </RevealLines>
            </div>
          </div>

          <div className="flex w-full items-end justify-between gap-2 sm:gap-6">
            {LABELS.map((l) => (
              <div key={l.name} className="min-w-0 flex-1 text-center">
                <p className="u-label truncate text-[0.66rem] text-white/55 sm:text-[0.72rem]">
                  {l.name}
                </p>
                <p className="u-mono text-[0.62rem] text-white/30 sm:text-[0.68rem]">{l.price}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
