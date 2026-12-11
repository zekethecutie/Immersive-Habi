import { useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { Environment, Lightformer, MeshDistortMaterial } from '@react-three/drei'
import { EffectComposer, Bloom, ChromaticAberration, Vignette, Noise } from '@react-three/postprocessing'
import * as THREE from 'three'
import { scrollStore } from '../lib/scrollStore'
import { prefersReducedMotion } from '../lib/anim'

/**
 * The world.
 *
 * One fixed, full-viewport WebGL scene sits behind the entire page. The DOM
 * content floats above it while a camera rig travels through keyframes as you
 * scroll — the knot is large and close in the hero, pulls back into a point
 * cloud over the work index, recentres and glows inside the dark Labs band,
 * then steps aside so a jelly soft-body takes the stage in the play strip,
 * drifts left for services, morphs cloth→wire→thread through the pinned
 * process, and finally dissolves into the particle field as a shallow sea rises
 * under the closing sections.
 *
 * The knot is the through-line, not the only actor: each region gets its own
 * object so the page keeps surprising you as you move through it.
 *
 * This is the structural idea behind lusion.co: not a page with a 3D widget,
 * but a 3D space with a page in it.
 */

type Key = {
  knot: [number, number, number]
  scale: number
  solid: number
  wire: number
  camZ: number
}

const KEYS: Key[] = [
  { knot: [2.05, 0.05, 0], scale: 1.25, solid: 1, wire: 0.05, camZ: 6.4 }, // hero
  { knot: [3.2, 1.3, -3.0], scale: 0.8, solid: 0.3, wire: 0.9, camZ: 7.3 }, // work
  { knot: [0, -0.35, -3.6], scale: 1.1, solid: 1, wire: 0.3, camZ: 6.6 }, // labs
  { knot: [-8.6, -3.5, -8.0], scale: 0.42, solid: 0.28, wire: 0.7, camZ: 8.8 }, // play · knot clears the frame for the jelly
  { knot: [-9.0, 3.2, -8.0], scale: 0.35, solid: 0, wire: 0.4, camZ: 10.0 }, // space · the dive owns the frame
  { knot: [-2.8, 0.4, -2.0], scale: 0.95, solid: 0.85, wire: 0.45, camZ: 6.9 }, // services
  { knot: [1.7, 0.1, -1.1], scale: 1.15, solid: 1, wire: 0.08, camZ: 6.0 }, // process · cloth
  { knot: [1.7, 0, -1.6], scale: 1.2, solid: 0.3, wire: 0.95, camZ: 6.6 }, // process · wire
  { knot: [1.7, -0.1, -2.0], scale: 1.3, solid: 0, wire: 1, camZ: 7.1 }, // process · thread
  { knot: [2.6, -0.6, -3.0], scale: 0.7, solid: 0.18, wire: 1, camZ: 7.5 }, // collective
  { knot: [0, 0.15, -0.8], scale: 1.45, solid: 0, wire: 1, camZ: 6.2 }, // contact
]

/**
 * Narrow viewports get the object tucked to the right edge, smaller and further
 * back, so full-width headlines always sit on clean paper instead of on top of
 * the knot. Read every frame from a module flag refreshed on resize.
 */
const view = { narrow: false }
function measureView() {
  view.narrow = typeof window !== 'undefined' && window.innerWidth < 1024
}

/**
 * The canvas is deliberately pointer-events:none — otherwise an invisible
 * full-screen WebGL layer would eat every click on the page. That also means
 * r3f's own state.pointer never updates, so the world is fed the cursor from a
 * window listener instead and normalised to NDC by hand.
 */
const ptr = { x: 0, y: 0 }
function installPointer() {
  const onMove = (e: PointerEvent) => {
    ptr.x = (e.clientX / window.innerWidth) * 2 - 1
    ptr.y = -((e.clientY / window.innerHeight) * 2 - 1)
  }
  const onLeave = () => {
    ptr.x = 0
    ptr.y = 0
  }
  window.addEventListener('pointermove', onMove, { passive: true })
  window.addEventListener('pointerleave', onLeave)
  return () => {
    window.removeEventListener('pointermove', onMove)
    window.removeEventListener('pointerleave', onLeave)
  }
}

/** Where each section's "moment" sits on the 0..1 scroll timeline. */
function measureStops(): number[] {
  const ids = [
    'top',
    'work',
    'labs',
    'play',
    'space',
    'services',
    'process-a',
    'process-b',
    'process-c',
    'collective',
    'contact',
  ]
  const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight)
  return ids.map((id) => {
    const el = document.getElementById(id)
    if (!el) return 0
    const abs = el.getBoundingClientRect().top + window.scrollY
    return THREE.MathUtils.clamp((abs - window.innerHeight * 0.45) / max, 0, 1)
  })
}

function useStops(): number[] {
  const [stops, setStops] = useState<number[]>(() => measureStops())
  useEffect(() => {
    // Re-measure once webfonts/canvas settle, or the journey drifts off-section.
    const m = () => setStops(measureStops())
    window.addEventListener('load', m)
    window.addEventListener('resize', m)
    const t = window.setTimeout(m, 1500)
    if (document.fonts?.ready) void document.fonts.ready.then(m)
    return () => {
      window.removeEventListener('load', m)
      window.removeEventListener('resize', m)
      window.clearTimeout(t)
    }
  }, [])
  return stops
}

const tmp = { x: 2.05, y: 0.05, z: 0, s: 1.25, solid: 1, wire: 0.05, camZ: 6.4 }

/**
 * A soft 0..1 gate for an actor that owns a slice of the scroll timeline.
 * Ramps in around `start`, holds, then ramps out around `end`, so each 3D
 * element can take the stage in its own section and hand off cleanly instead of
 * everything crowding the frame at once.
 */
function windowPresence(t: number, start: number, end: number, fade: number) {
  const a = THREE.MathUtils.smoothstep(t, start - fade, start + fade)
  const b = 1 - THREE.MathUtils.smoothstep(t, end - fade, end + fade)
  return THREE.MathUtils.clamp(a * b, 0, 1)
}

const JELLY_POS = new THREE.Vector3()
const JELLY_NDC = new THREE.Vector3()

/**
 * Jelly — a soft-body blob for the Labs "play" strip.
 *
 * Not the knot: a genuinely squishy object. An icosahedron wearing drei's
 * distort material runs a simplex-noise wobble, and a small spring drives
 * squash-&-stretch whenever the cursor gets close or the page is scrolling fast,
 * so it reads as something you can press. Iridescent physical material + the
 * shared Lightformer environment give it real highlights.
 */
function JellyBlob({ stops }: { stops: number[] }) {
  const group = useRef<THREE.Group>(null)
  // drei's distort material extends MeshPhysicalMaterial; the ref type is fiddly
  // across versions, so we poke the two uniforms we care about through `any`.
  const mat = useRef<any>(null)
  const reduced = prefersReducedMotion()
  const spring = useRef({ squash: 0, vel: 0 })

  useFrame((state, delta) => {
    const g = group.current
    if (!g) return
    const t = scrollStore.progress
    const p = windowPresence(t, stops[2] ?? 0, stops[4] ?? 1, 0.05)
    g.visible = p > 0.01
    if (!g.visible) return

    const time = reduced ? 0 : state.clock.elapsedTime

    // Where is the blob on screen right now? Compare against the cursor.
    g.getWorldPosition(JELLY_POS)
    JELLY_NDC.copy(JELLY_POS).project(state.camera)
    const dist = Math.hypot(ptr.x - JELLY_NDC.x, ptr.y - JELLY_NDC.y)
    const near = THREE.MathUtils.clamp(1 - dist / 0.7, 0, 1)
    const speedKick = Math.min(0.45, Math.abs(scrollStore.velocity) * 0.00012)

    // Critically-ish damped spring toward the press target.
    const target = near * 0.55 + speedKick
    const s = spring.current
    const acc = (target - s.squash) * 46 - s.vel * 7
    s.vel += acc * delta
    s.squash += s.vel * delta
    const sq = THREE.MathUtils.clamp(s.squash, -0.4, 0.9)

    // On phones the caption owns the width, so the blob floats up into the
    // empty top-right band, smaller, instead of sitting under the type.
    const homeX = view.narrow ? 1.35 : 2.4
    const homeY = view.narrow ? 1.5 : -0.2
    const narrowScale = view.narrow ? 0.72 : 1

    g.scale.set(
      p * narrowScale * (1 + sq * 0.34),
      p * narrowScale * (1 - sq * 0.42),
      p * narrowScale * (1 + sq * 0.2),
    )
    g.position.y = homeY + Math.sin(time * 0.7) * 0.13
    g.position.x = homeX + Math.sin(time * 0.35) * 0.1
    if (!reduced) {
      g.rotation.y += delta * 0.28
      g.rotation.x = Math.sin(time * 0.4) * 0.12
    }

    if (mat.current) {
      mat.current.distort = THREE.MathUtils.damp(
        mat.current.distort ?? 0.3,
        0.26 + near * 0.55 + Math.abs(scrollStore.velocity) * 0.00008,
        5,
        delta,
      )
      mat.current.speed = 1.7 + near * 3.2
    }
  })

  return (
    <group ref={group} position={[2.4, -0.2, -1.2]} visible={false}>
      <mesh castShadow>
        <icosahedronGeometry args={[1.15, 24]} />
        <MeshDistortMaterial
          ref={mat}
          color="#d8d9e2"
          roughness={0.12}
          metalness={0.14}
          clearcoat={1}
          clearcoatRoughness={0.1}
          iridescence={0.75}
          iridescenceIOR={1.4}
          sheen={0.85}
          sheenColor="#b3b4c0"
          emissive="#3c3d46"
          emissiveIntensity={0.18}
          distort={0.3}
          speed={2}
        />
      </mesh>
    </group>
  )
}

const NDC = new THREE.Vector3()

type BlobSpec = {
  home: [number, number, number]
  r: number
  color: string
  phase: number
}

/**
 * The hero bodies — four soft objects that you can actually push.
 *
 * The knot is the hero's centrepiece, but a centrepiece you can't touch is a
 * wallpaper. These drift around it on their own springs, and each frame the
 * cursor's screen position is compared to each body's projected position: get
 * close and it is shoved aside, squashed along the axis you pressed it from,
 * then overshoots and settles back. Same idea as lusion.co's hero, our shapes.
 */
const HERO_BLOBS: BlobSpec[] = [
  { home: [3.55, 1.3, -0.4], r: 0.42, color: '#cfd0da', phase: 0.0 },
  { home: [4.35, -0.8, -1.9], r: 0.3, color: '#9c9da8', phase: 2.2 },
  { home: [2.6, -1.6, 0.5], r: 0.24, color: '#84858f', phase: 4.1 },
  { home: [0.95, 1.75, -2.4], r: 0.28, color: '#b3b4c0', phase: 5.4 },
]

function SoftBody({
  spec,
  stops,
  index,
}: {
  spec: BlobSpec
  stops: number[]
  index: number
}) {
  const group = useRef<THREE.Group>(null)
  const mesh = useRef<THREE.Mesh>(null)
  const mat = useRef<any>(null)
  const reduced = prefersReducedMotion()
  const s = useRef({ x: 0, y: 0, vx: 0, vy: 0, sq: 0, sv: 0, sa: 0 })

  useFrame((state, delta) => {
    const g = group.current
    if (!g) return
    const t = scrollStore.progress
    // Owns the hero, hands over as the work index arrives.
    const p = windowPresence(t, -0.2, stops[1] ?? 0.16, 0.07)
    g.visible = p > 0.012
    if (!g.visible) return

    const time = reduced ? 0 : state.clock.elapsedTime
    const narrow = view.narrow
    const hx = narrow ? spec.home[0] * 0.5 : spec.home[0]
    const hy = narrow ? spec.home[1] * 0.55 - 1.9 : spec.home[1]
    const hz = spec.home[2]

    // Where is the body on screen, and how near is the cursor to it?
    NDC.set(hx + s.current.x, hy + s.current.y, hz).project(state.camera)
    const dx = NDC.x - ptr.x
    const dy = NDC.y - ptr.y
    const dist = Math.hypot(dx, dy)
    const near = THREE.MathUtils.clamp(1 - dist / 0.62, 0, 1)
    const inv = dist > 1e-4 ? 1 / dist : 0

    // Repulsion in NDC, converted to an approximate world push at this depth.
    const push = near * near * 0.95
    const tx = dx * inv * push
    const ty = dy * inv * push

    const k = 34
    const d = 6.4
    s.current.vx += ((tx - s.current.x) * k - s.current.vx * d) * delta
    s.current.vy += ((ty - s.current.y) * k - s.current.vy * d) * delta
    s.current.x += s.current.vx * delta
    s.current.y += s.current.vy * delta

    // Squash: pressed toward 1, released springs back through 0 and rings.
    s.current.sv += ((near * 0.8 - s.current.sq) * 48 - s.current.sv * 7.2) * delta
    s.current.sq += s.current.sv * delta
    const sq = THREE.MathUtils.clamp(s.current.sq, -0.45, 1)

    // Idle drift so the cluster never looks frozen.
    const bob = Math.sin(time * 0.55 + spec.phase) * 0.12
    const sway = Math.cos(time * 0.4 + spec.phase * 1.3) * 0.1

    const scale = p * (narrow ? 0.78 : 1)
    g.position.set(hx + s.current.x + sway, hy + s.current.y + bob, hz)
    g.scale.set(
      scale * (1 + sq * 0.3 + Math.sin(time * 1.1 + spec.phase) * 0.03),
      scale * (1 - sq * 0.36),
      scale * (1 + sq * 0.16),
    )
    s.current.sa += (index * 0.4 + time * 0.22 - s.current.sa) * Math.min(1, delta * 2)
    g.rotation.set(Math.sin(s.current.sa) * 0.4, s.current.sa, 0)

    if (mat.current) {
      mat.current.distort = THREE.MathUtils.damp(
        mat.current.distort ?? 0.24,
        0.2 + near * 0.5 + Math.abs(scrollStore.velocity) * 0.00006,
        6,
        delta,
      )
      mat.current.speed = 1.4 + near * 3.6
    }
  })

  return (
    <group ref={group} visible={false}>
      <mesh ref={mesh}>
        <icosahedronGeometry args={[spec.r, 18]} />
        <MeshDistortMaterial
          ref={mat}
          color={spec.color}
          roughness={0.14}
          metalness={0.1}
          clearcoat={1}
          clearcoatRoughness={0.14}
          iridescence={0.7}
          iridescenceIOR={1.35}
          sheen={0.7}
          sheenColor="#ffffff"
          transparent
          opacity={0.94}
          distort={0.24}
          speed={1.6}
        />
      </mesh>
    </group>
  )
}

function HeroBodies({ stops }: { stops: number[] }) {
  return (
    <>
      {HERO_BLOBS.map((b, i) => (
        <SoftBody key={i} spec={b} stops={stops} index={i} />
      ))}
    </>
  )
}

const RIBBON_FRAG = /* glsl */ `
  uniform float uTime;
  uniform vec3 uA;
  uniform vec3 uB;
  uniform float uOpacity;
  varying vec2 vUv;
  void main() {
    // Woven bands running along the length of the strip, plus a travelling
    // highlight so it reads as light moving over fabric rather than a gradient.
    float bands = sin(vUv.x * 120.0 + uTime * 1.4) * 0.5 + 0.5;
    float warp = sin(vUv.y * 26.0 - uTime * 0.8) * 0.5 + 0.5;
    float sheen = pow(sin(vUv.x * 6.2831 - uTime * 0.55) * 0.5 + 0.5, 5.0);
    vec3 col = mix(uA, uB, bands * 0.65 + warp * 0.35);
    col += sheen * 0.55;
    float edge = smoothstep(0.0, 0.14, vUv.y) * smoothstep(1.0, 0.86, vUv.y);
    gl_FragColor = vec4(col, uOpacity * (0.42 + 0.58 * edge));
  }
`

/**
 * Ribbon — the services band's own object.
 *
 * A long strip swept along a Catmull-Rom curve and twisted as it goes, so it
 * behaves like fabric catching light rather than a tube. Flowing in from the
 * side while the knot steps back keeps the world moving between sections.
 */
function Ribbon({ stops }: { stops: number[] }) {
  const mesh = useRef<THREE.Mesh>(null)
  const reduced = prefersReducedMotion()
  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uA: { value: new THREE.Color('#d8d9e2') },
      uB: { value: new THREE.Color('#b3b4c0') },
      uOpacity: { value: 0 },
    }),
    [],
  )

  const geometry = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-7.5, 1.6, -3.2),
      new THREE.Vector3(-3.4, -0.9, -1.2),
      new THREE.Vector3(0.6, 1.1, -2.6),
      new THREE.Vector3(4.4, -0.5, -1.4),
      new THREE.Vector3(8.2, 1.4, -3.6),
    ])
    const g = new THREE.TubeGeometry(curve, 320, 0.62, 14, false)
    // Flatten the tube into a ribbon and give it a slow twist along its length.
    const pos = g.attributes.position as THREE.BufferAttribute
    const count = pos.count
    const radial = 15
    for (let i = 0; i < count; i++) {
      const t = Math.floor(i / radial) / (count / radial - 1)
      const x = pos.getX(i)
      const y = pos.getY(i)
      const z = pos.getZ(i)
      const ang = t * Math.PI * 2.4
      const ny = y * Math.cos(ang) - z * 0.34 * Math.sin(ang)
      const nz = y * 0.34 * Math.sin(ang) + z * Math.cos(ang)
      pos.setXYZ(i, x, ny * 0.16, nz * 2.6)
    }
    pos.needsUpdate = true
    g.computeVertexNormals()
    return g
  }, [])

  useEffect(() => () => geometry.dispose(), [geometry])

  useFrame((state, delta) => {
    const m = mesh.current
    if (!m) return
    const t = scrollStore.progress
    const p = windowPresence(t, stops[5] ?? 0.6, stops[6] ?? 0.8, 0.07)
    m.visible = p > 0.012
    uniforms.uOpacity.value = THREE.MathUtils.damp(uniforms.uOpacity.value, p * 0.9, 4, delta)
    if (!m.visible) return
    uniforms.uTime.value = reduced ? 0 : state.clock.elapsedTime
    m.rotation.z = Math.sin(state.clock.elapsedTime * 0.18) * 0.12
    m.position.y = -0.4 + Math.sin(state.clock.elapsedTime * 0.3) * 0.16
  })

  return (
    <mesh ref={mesh} geometry={geometry} visible={false}>
      <shaderMaterial
        uniforms={uniforms}
        fragmentShader={RIBBON_FRAG}
        vertexShader={/* glsl */ `
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `}
        transparent
        depthWrite={false}
        side={THREE.DoubleSide}
        blending={THREE.AdditiveBlending}
      />
    </mesh>
  )
}

const WATER_VERT = /* glsl */ `
  uniform float uTime;
  varying vec3 vWorldPos;
  varying vec3 vNormal;
  varying float vH;

  float wave(vec2 p, vec2 dir, float freq, float speed, float amp) {
    return sin(dot(p, dir) * freq + uTime * speed) * amp;
  }
  float heightAt(vec2 p) {
    float h = 0.0;
    h += wave(p, normalize(vec2(1.0, 0.35)), 2.2, 1.0, 0.10);
    h += wave(p, normalize(vec2(-0.5, 1.0)), 3.6, 1.5, 0.06);
    h += wave(p, normalize(vec2(0.8, -0.6)), 6.0, 2.1, 0.032);
    h += wave(p, normalize(vec2(-1.0, -0.2)), 9.5, 2.8, 0.016);
    return h;
  }
  void main() {
    vec3 p = position;
    vec2 q = p.xy;
    float h = heightAt(q);
    p.z += h;
    float e = 0.14;
    float hx = heightAt(q + vec2(e, 0.0));
    float hy = heightAt(q + vec2(0.0, e));
    vec3 tx = vec3(e, 0.0, hx - h);
    vec3 ty = vec3(0.0, e, hy - h);
    vec3 n = normalize(cross(tx, ty));
    vec4 wp = modelMatrix * vec4(p, 1.0);
    vWorldPos = wp.xyz;
    vNormal = normalize(mat3(modelMatrix) * n);
    vH = h;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`

const WATER_FRAG = /* glsl */ `
  uniform vec3 uDeep;
  uniform vec3 uShallow;
  uniform vec3 uAccent;
  varying vec3 vWorldPos;
  varying vec3 vNormal;
  varying float vH;
  void main() {
    vec3 N = normalize(vNormal);
    vec3 V = normalize(cameraPosition - vWorldPos);
    float fres = pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 3.0);
    vec3 L = normalize(vec3(0.35, 0.7, 0.5));
    vec3 H = normalize(L + V);
    float spec = pow(clamp(dot(N, H), 0.0, 1.0), 90.0);
    vec3 base = mix(uDeep, uShallow, fres * 0.55);
    base = mix(base, uAccent, clamp(vH * 3.0 + 0.18, 0.0, 0.35));
    vec3 col = base + spec * 0.45;
    gl_FragColor = vec4(col, 0.92);
  }
`

/**
 * Water — a shallow reflective sea for the closing movement (collective →
 * contact). A high-segment plane displaced by four summed sine octaves, shaded
 * with a cheap fresnel + specular so it catches the same lights as everything
 * else. Rises into frame as the knot dissolves to thread, giving the footer a
 * sense of standing at the edge of something.
 */
function WaterPlane({ stops }: { stops: number[] }) {
  const group = useRef<THREE.Group>(null)
  const reduced = prefersReducedMotion()
  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uDeep: { value: new THREE.Color('#08080a') },
      uShallow: { value: new THREE.Color('#c2c3cf') },
      uAccent: { value: new THREE.Color('#84858f') },
    }),
    [],
  )

  useFrame((state) => {
    const g = group.current
    if (!g) return
    const t = scrollStore.progress
    const p = windowPresence(t, stops[9] ?? 0, 1.08, 0.07)
    g.visible = p > 0.01
    if (!g.visible) return
    uniforms.uTime.value = reduced ? 0 : state.clock.elapsedTime
    g.scale.setScalar(0.55 + p * 0.7)
    g.position.y = -1.5 - (1 - p) * 1.4
  })

  return (
    <group ref={group} position={[0, -1.5, -1.0]} rotation-x={-Math.PI / 2} visible={false}>
      <mesh>
        <planeGeometry args={[46, 46, 140, 140]} />
        <shaderMaterial
          uniforms={uniforms}
          vertexShader={WATER_VERT}
          fragmentShader={WATER_FRAG}
          transparent
        />
      </mesh>
    </group>
  )
}

function KnotRig({ stops }: { stops: number[] }) {
  const group = useRef<THREE.Group>(null)
  const solidMat = useRef<THREE.MeshPhysicalMaterial>(null)
  const shellMat = useRef<THREE.PointsMaterial>(null)
  const reduced = prefersReducedMotion()

  const geometry = useMemo(() => new THREE.TorusKnotGeometry(1, 0.3, 200, 32), [])
  const shellColorA = useMemo(() => new THREE.Color('#c2c3cf'), [])
  const shellColorB = useMemo(() => new THREE.Color('#b3b4c0'), [])

  useEffect(() => {
    measureView()
    window.addEventListener('resize', measureView)
    const offPointer = installPointer()
    return () => {
      window.removeEventListener('resize', measureView)
      offPointer()
    }
  }, [])

  useFrame((state, delta) => {
    const t = scrollStore.progress
    const theme = scrollStore.theme

    // Locate the current keyframe segment and ease within it.
    let i = 0
    while (i < stops.length - 2 && t > stops[i + 1]) i++
    const span = Math.max(1e-4, stops[i + 1] - stops[i])
    const u = THREE.MathUtils.clamp((t - stops[i]) / span, 0, 1)
    const e = u * u * (3 - 2 * u) // smoothstep
    const a = KEYS[i]
    const b = KEYS[Math.min(i + 1, KEYS.length - 1)]
    const L = THREE.MathUtils.lerp

    const tx = L(a.knot[0], b.knot[0], e)
    const ty = L(a.knot[1], b.knot[1], e)
    const tz = L(a.knot[2], b.knot[2], e)
    let ts = L(a.scale, b.scale, e)
    const tSolid = L(a.solid, b.solid, e)
    const tWire = L(a.wire, b.wire, e)
    let tCamZ = L(a.camZ, b.camZ, e)
    let fx = tx
    let fy = ty

    // On phones the headline owns the full width, so the object drops into the
    // empty band beneath the CTAs — present and alive, but never under the type.
    // Damping below keeps the resize transition smooth.
    if (view.narrow) {
      fx = tx + 0.4
      fy = ty - 1.7
      ts *= 0.85
      tCamZ += 0.8
    }

    // Damp toward targets so scroll jumps still read as camera moves.
    tmp.x = THREE.MathUtils.damp(tmp.x, fx, 3, delta)
    tmp.y = THREE.MathUtils.damp(tmp.y, fy, 3, delta)
    tmp.z = THREE.MathUtils.damp(tmp.z, tz, 3, delta)
    tmp.s = THREE.MathUtils.damp(tmp.s, ts, 3, delta)
    tmp.solid = THREE.MathUtils.damp(tmp.solid, tSolid, 4, delta)
    tmp.wire = THREE.MathUtils.damp(tmp.wire, tWire, 4, delta)
    tmp.camZ = THREE.MathUtils.damp(tmp.camZ, tCamZ, 3, delta)

    if (group.current) {
      group.current.position.set(tmp.x, tmp.y, tmp.z)
      group.current.scale.setScalar(tmp.s)

      // Lean into the cursor, turn with the scroll, spin on its own.
      const px = ptr.y * 0.3
      const py = ptr.x * 0.45
      group.current.rotation.x = THREE.MathUtils.damp(group.current.rotation.x, px, 2.2, delta)
      group.current.rotation.y = THREE.MathUtils.damp(
        group.current.rotation.y,
        py + t * Math.PI * 1.5,
        2.2,
        delta,
      )
      if (!reduced) group.current.rotation.z += delta * 0.1
    }

    if (solidMat.current) {
      solidMat.current.opacity = tmp.solid
      solidMat.current.visible = tmp.solid > 0.02
      solidMat.current.iridescence = 0.55 + Math.sin(state.clock.elapsedTime * 0.6) * 0.18
      // The knot glows from within once the world goes dark — and that glow is
      // what the bloom pass picks up (threshold 1.0, HDR buffer). Kept low so
      // it reads as inner light, not a blown-out blob over the lab cards.
      solidMat.current.emissiveIntensity = theme * 0.34
    }
    if (shellMat.current) {
      shellMat.current.opacity = tmp.wire * 0.75
      shellMat.current.visible = tmp.wire > 0.02
      shellMat.current.color.copy(shellColorA).lerp(shellColorB, theme * 0.6)
    }

    // Camera: pointer parallax + a roll proportional to scroll velocity.
    const cam = state.camera
    cam.position.x = THREE.MathUtils.damp(cam.position.x, ptr.x * 0.35, 2, delta)
    cam.position.y = THREE.MathUtils.damp(cam.position.y, ptr.y * 0.22, 2, delta)
    cam.position.z = tmp.camZ
    cam.lookAt(0, 0, 0)
    cam.rotation.z = THREE.MathUtils.damp(
      cam.rotation.z,
      THREE.MathUtils.clamp(scrollStore.velocity * 0.00002, -0.06, 0.06),
      3,
      delta,
    )
  })

  return (
    <group ref={group}>
      <mesh geometry={geometry}>
        <meshPhysicalMaterial
          ref={solidMat}
          color="#d8d9e2"
          roughness={0.16}
          metalness={0.12}
          clearcoat={1}
          clearcoatRoughness={0.12}
          iridescence={0.6}
          iridescenceIOR={1.3}
          sheen={0.6}
          sheenColor="#b3b4c0"
          emissive="#3c3d46"
          emissiveIntensity={0}
          transparent
        />
      </mesh>
      {/* Point shell: the knot's own vertices, used for the wireframe and
          dissolve states so the object never pops between forms. */}
      <points geometry={geometry}>
        <pointsMaterial
          ref={shellMat}
          size={0.022}
          color="#c2c3cf"
          transparent
          opacity={0}
          depthWrite={false}
          sizeAttenuation
        />
      </points>
    </group>
  )
}

const FIELD_VERT = /* glsl */ `
  uniform float uTime;
  attribute float aScale;
  attribute float aPhase;
  attribute float aMix;
  varying float vTw;
  varying float vMix;
  void main() {
    vec3 p = position;
    p.x += sin(uTime * 0.22 + aPhase) * 0.4;
    p.y += cos(uTime * 0.18 + aPhase * 1.7) * 0.35;
    p.z += sin(uTime * 0.15 + aPhase * 0.6) * 0.3;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = aScale * (26.0 / -mv.z);
    vTw = 0.5 + 0.5 * sin(uTime * 1.4 + aPhase * 3.1);
    vMix = aMix;
  }
`

const FIELD_FRAG = /* glsl */ `
  uniform float uTheme;
  uniform vec3 uLight;
  uniform vec3 uDarkA;
  uniform vec3 uDarkB;
  varying float vTw;
  varying float vMix;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    if (d > 0.5) discard;
    float a = smoothstep(0.5, 0.05, d);
    vec3 col = mix(uLight, mix(uDarkA, uDarkB, vMix), uTheme);
    float alpha = mix(0.28, 0.85, uTheme) * a * (0.3 + 0.7 * vTw);
    gl_FragColor = vec4(col, alpha);
  }
`

function Field() {
  const reduced = prefersReducedMotion()
  const { geometry, material } = useMemo(() => {
    const COUNT = 2000
    const pos = new Float32Array(COUNT * 3)
    const scale = new Float32Array(COUNT)
    const phase = new Float32Array(COUNT)
    const mix = new Float32Array(COUNT)
    for (let i = 0; i < COUNT; i++) {
      pos[i * 3] = THREE.MathUtils.randFloatSpread(20)
      pos[i * 3 + 1] = THREE.MathUtils.randFloatSpread(12)
      pos[i * 3 + 2] = THREE.MathUtils.randFloat(-7, 1)
      scale[i] = THREE.MathUtils.randFloat(0.6, 2.2)
      phase[i] = Math.random() * Math.PI * 2
      mix[i] = Math.random()
    }
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    geometry.setAttribute('aScale', new THREE.BufferAttribute(scale, 1))
    geometry.setAttribute('aPhase', new THREE.BufferAttribute(phase, 1))
    geometry.setAttribute('aMix', new THREE.BufferAttribute(mix, 1))
    const material = new THREE.ShaderMaterial({
      vertexShader: FIELD_VERT,
      fragmentShader: FIELD_FRAG,
      transparent: true,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uTheme: { value: 0 },
        uLight: { value: new THREE.Color('#c2c3cf') },
        uDarkA: { value: new THREE.Color('#c2c3cf') },
        uDarkB: { value: new THREE.Color('#b3b4c0') },
      },
    })
    return { geometry, material }
  }, [])

  useFrame((state, delta) => {
    material.uniforms.uTime.value = reduced ? 0 : state.clock.elapsedTime
    material.uniforms.uTheme.value = THREE.MathUtils.damp(
      material.uniforms.uTheme.value,
      scrollStore.theme,
      3,
      delta,
    )
  })

  return <points geometry={geometry} material={material} />
}

const PAPER = new THREE.Color('#101014')
const INK = new THREE.Color('#08080a')
const bgColor = new THREE.Color()

/**
 * The canvas paints the world colour itself.
 * Post-processing compositors discard a transparent clear colour, so instead of
 * relying on CSS behind an alpha canvas, the scene clears to the theme colour
 * every frame — paper in daylight, ink inside Labs.
 */
function Backdrop() {
  useFrame(({ gl }) => {
    bgColor.copy(PAPER).lerp(INK, scrollStore.theme)
    gl.setClearColor(bgColor, 1)
  })
  return null
}

function Lights() {  return (
    <>
      <ambientLight intensity={0.45} />
      <directionalLight position={[4, 6, 5]} intensity={1.15} color="#ffffff" />
      <pointLight position={[-5, -2, -3]} intensity={26} color="#8f909b" />
      <pointLight position={[5, 3, -4]} intensity={22} color="#84858f" />
      {/* Local light-former environment: real reflections, no HDR download. */}
      <Environment resolution={128} frames={1}>
        <Lightformer form="rect" intensity={1.7} position={[0, 5, -6]} scale={[12, 7, 1]} color="#ffffff" />
        <Lightformer form="rect" intensity={1.7} position={[-6, 0, -2]} rotation-y={Math.PI / 2} scale={[9, 5, 1]} color="#c2c3cf" />
        <Lightformer form="rect" intensity={1.5} position={[6, -1, -2]} rotation-y={-Math.PI / 2} scale={[9, 5, 1]} color="#8f909b" />
        <Lightformer form="circle" intensity={1.1} position={[0, -5, 4]} scale={[7, 7, 1]} color="#84858f" />
      </Environment>
    </>
  )
}

export default function Scene() {
  const stops = useStops()
  // ?nofx renders the raw scene without post-processing — a debugging hatch
  // and a graceful fallback for machines that can't afford the composer.
  const noFx = typeof window !== 'undefined' && window.location.search.includes('nofx')
  return (
    <div className="pointer-events-none fixed inset-0 -z-10" aria-hidden>
      <Canvas
        dpr={[1, 1.75]}
        camera={{ position: [0, 0, 6.4], fov: 42 }}
        gl={{ antialias: true, alpha: false, powerPreference: 'high-performance' }}
      >
        <Backdrop />
        <Lights />
        <Field />
        <KnotRig stops={stops} />
        <HeroBodies stops={stops} />
        <JellyBlob stops={stops} />
        <Ribbon stops={stops} />
        <WaterPlane stops={stops} />
        {!noFx && (
          <EffectComposer multisampling={4}>
            <Bloom intensity={0.4} luminanceThreshold={1} luminanceSmoothing={0.2} mipmapBlur radius={0.72} />
            <ChromaticAberration offset={[0.0007, 0.0005]} />
            <Vignette eskil={false} offset={0.28} darkness={0.35} />
            <Noise premultiply opacity={0.05} />
          </EffectComposer>
        )}
      </Canvas>
    </div>
  )
}
