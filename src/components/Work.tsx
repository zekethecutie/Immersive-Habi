import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { prefersReducedMotion } from '../lib/anim'
import { getLenis } from '../lib/useLenis'

gsap.registerPlugin(ScrollTrigger)

/**
 * The stair — selected work as a spiral staircase.
 *
 * One piece of maths drives everything: the same helix positions the WebGL
 * treads, the handrail tube and the DOM case cards, which are placed with real
 * CSS 3D transforms inside a matched perspective. The r3f camera's fov is set
 * from that same perspective distance, so a card and the tread under it are
 * provably the same point in space rather than two approximations that
 * happen to look similar.
 *
 * Scrolling turns the stair (spin) and lifts it (we climb), locked together at
 * one ratio: a card reaches front-centre exactly when it reaches eye height.
 * The cards stay real buttons — clickable, focusable, selectable text — which
 * is the whole reason to project DOM into 3D instead of rasterising it to a
 * texture.
 *
 * Sequence-wise this is the descent: paper hero → ink stairwell → the labs →
 * the dive. The section goes dark on purpose, because additive glow is
 * invisible on white.
 */

type Project = {
  index: string
  title: string
  client: string
  kind: string
  year: string
  disciplines: string[]
  blurb: string
  detail: string[]
  stats: { k: string; v: string }[]
  tint: string
  accent: string
  reserved?: boolean
}

const PROJECTS: Project[] = [
  {
    index: '01',
    title: 'habi',
    client: 'self-initiated',
    kind: 'this site',
    year: '2026',
    disciplines: ['design', 'development', 'motion', 'webgl'],
    blurb: 'The studio flagship. One continuous WebGL world under a whole page.',
    detail: [
      'Every scroll position on this page is a camera keyframe in a single scene that never unmounts — the knot, the soft bodies, the ribbon and the water are one world you travel through, not six illustrations that swap. The dive and this staircase are separate canvases, mounted only while their section owns the viewport, so the frame budget is spent where your eyes are.',
      'The question every client asks a young studio is "what would you do for us?". This is the answer, made of nothing we downloaded: no HDRIs, no purchased models, no stock footage. Type is General Sans standing in for Aeonik, and IBM Plex Mono — the same freely-licensed mono lusion.co sets its metadata in.',
    ],
    stats: [
      { k: 'canvases', v: 'one world, six actors' },
      { k: 'downloaded assets', v: '0 kb' },
      { k: 'shaders', v: 'written here' },
    ],
    tint: 'linear-gradient(150deg, rgba(240,241,250,0.14), rgba(240,241,250,0.04) 55%, rgba(150,150,158,0.09))',
    accent: '#f0f1fa',
  },
  {
    index: '02',
    title: 'quillora',
    client: 'self-initiated',
    kind: 'product · creative network',
    year: '2025',
    disciplines: ['product', 'design', 'development'],
    blurb: 'A network for creatives — where this collective met and learned to ship product.',
    detail: [
      'Profiles, a feed, messaging and showcases: a working product rather than a page. Building it is the reason habi talks about systems instead of screens. A portfolio site is a single view; a network has empty states, permissions, half-filled profiles and people who arrive unsure what they are.',
      'The part that carries over to client work is the discipline of the boring cases — what the layout does with one word, with nine, with no image, with a name in Arabic script. Most sites fail there and look fine in the demo.',
    ],
    stats: [
      { k: 'surfaces', v: 'web + mobile web' },
      { k: 'concern', v: 'state, not decoration' },
      { k: 'status', v: 'live' },
    ],
    tint: 'linear-gradient(150deg, rgba(216,217,226,0.12), rgba(240,241,250,0.03) 60%, rgba(150,150,158,0.08))',
    accent: '#d8d9e2',
  },
  {
    index: '03',
    title: 'the dive',
    client: 'study, this site',
    kind: 'webgl · shader',
    year: '2026',
    disciplines: ['glsl', 'simulation', 'art direction'],
    blurb: 'A black hole solved with maths instead of a render farm.',
    detail: [
      'Scroll-driven gravitational lensing: light bent by an analytic 1/b² deflection, an accretion disk drawn twice so the lensed far side arcs over the shadow, relativistic beaming that turns the approaching limb up and the receding one down, and a photon ring at 1.5 Schwarzschild radii. Inside the horizon is true black — nothing is being emitted there.',
      'It is a real-time approximation of a simulation, not a precomputed one, and it costs about four kilobytes of GLSL. That is the practical lesson: the expensive-looking thing is usually the cheap-looking maths, and knowing which part of the frame budget you are spending is the actual job.',
    ],
    stats: [
      { k: 'assets', v: '0 kb, pure shader' },
      { k: 'driven by', v: 'scroll position' },
      { k: 'reference', v: 'Interstellar / Gargantua' },
    ],
    tint: 'linear-gradient(150deg, rgba(194,195,207,0.13), rgba(240,241,250,0.04) 58%, rgba(116,116,124,0.10))',
    accent: '#c2c3cf',
  },
  {
    index: '04',
    title: 'soft bodies',
    client: 'study, this site',
    kind: 'webgl · interaction',
    year: '2026',
    disciplines: ['physics', 'shaders', 'interaction'],
    blurb: 'Squishy things that move out of your cursor and spring back.',
    detail: [
      'Four bodies orbit their own home positions and are repelled along the cursor axis with a damped spring, each with a separate squash spring running four times faster so the deformation settles before the position does. That offset is the whole trick — it is what makes a shape feel like it has mass instead of a slider value attached to it.',
      'The distortion amplitude is driven by cursor proximity and by scroll velocity, so the bodies agitate when you move fast and calm down when you stop. Pointer coordinates come from a window listener rather than the canvas: the WebGL layer is pointer-events-none, so the framework itself never sees the cursor.',
    ],
    stats: [
      { k: 'springs', v: 'position + squash' },
      { k: 'material', v: 'clearcoat, iridescence, sheen' },
      { k: 'input', v: 'cursor + velocity' },
    ],
    tint: 'linear-gradient(150deg, rgba(240,241,250,0.10), rgba(169,169,180,0.05) 55%, rgba(150,150,158,0.09))',
    accent: '#a9a9b4',
  },
  {
    index: '05',
    title: 'the weave',
    client: 'study, this site',
    kind: 'motion · identity',
    year: '2026',
    disciplines: ['identity', 'gsap', 'procedural'],
    blurb: 'A studio mark made of threads that behave like thread.',
    detail: [
      'The name means to weave, so the interface is loom-logic: a knot that unwinds into a ribbon, a rail that tracks your progress in warp and weft, lines drawn procedurally from scroll velocity and pinned at both edges so they whip when you move. Nothing on the page is a decoration that ignores what you are doing.',
      'The page transition is the same idea — a curtain of threads closes over the old view and opens on the new one, timed so the destination is already painted underneath before it parts. Perceived speed is a design decision, not a network fact.',
    ],
    stats: [
      { k: 'animation', v: 'gsap + lenis, one clock' },
      { k: 'transition', v: 'thread curtain' },
      { k: 'handwriting', v: 'rejected, on purpose' },
    ],
    tint: 'linear-gradient(150deg, rgba(216,217,226,0.09), rgba(240,241,250,0.03) 60%, rgba(116,116,124,0.08))',
    accent: '#96969e',
  },
  {
    index: '06',
    title: 'your project',
    client: 'reserved',
    kind: 'slot open · q1',
    year: '2026',
    disciplines: ['your brief here'],
    blurb: 'The next step on this stair is empty, and it is waiting for a real brief.',
    detail: [
      'Two sprint slots open for q1. Bring a problem worth weaving and it lands here — with the strategy work, the design system, the build and the numbers behind it.',
      'We are honest about what we have not done yet: no client logos, no case studies with ndas, no revenue to quote. Everything above is work we commissioned ourselves, which is the only proof available when the phone book is empty.',
    ],
    stats: [
      { k: 'capacity', v: '2 sprints' },
      { k: 'next step', v: 'yours' },
    ],
    tint: 'linear-gradient(150deg, rgba(150,150,158,0.10), rgba(240,241,250,0.03) 60%, rgba(116,116,124,0.07))',
    accent: '#8f909b',
    reserved: true,
  },
]

const N = PROJECTS.length
const ANGLE_STEP = 0.62
/** How far the stair turns across the whole scroll: one card to the front, then past it. */
const SPAN = (N - 1) * ANGLE_STEP + 0.3
/** Treads and rails that keep turning past the first and last case. */
const TAIL_STEPS = 3
const TAIL = TAIL_STEPS * ANGLE_STEP

type Geo = {
  w: number
  h: number
  narrow: boolean
  P: number
  R: number
  D: number
  STEP: number
  cw: number
  axisX: number
  axisY: number
  spanY: number
  fov: number
}

function geoFor(w: number, h: number): Geo {
  const narrow = w < 860
  const P = narrow ? 900 : 1550
  const R = narrow ? Math.min(w * 0.3, 260) : Math.min(w * 0.25, 370)
  const STEP = narrow ? Math.min(h * 0.28, 210) : Math.min(h * 0.2, 168)
  return {
    w,
    h,
    narrow,
    P,
    R,
    // Front card sits almost on the projection plane so it renders at full size;
    // the far side then lands at roughly -2R and shrinks by perspective alone.
    D: R + (narrow ? 20 : 44),
    STEP,
    cw: narrow ? Math.min(w * 0.56, 300) : Math.min(w * 0.235, 344),
    axisX: narrow ? 0 : w * 0.145,
    // The front step is always eye height; the copy layer floats above and
    // below it. Offsetting the axis on a phone just pushes the stair off-screen.
    axisY: 0,
    spanY: ((SPAN + 2 * TAIL) / ANGLE_STEP) * STEP + 240,
    fov: (2 * Math.atan(h / 2 / P) * 180) / Math.PI,
  }
}

/** Shared frame state: one writer (the ticker), three readers (DOM, rail, dust). */
const stair = {
  p: 0,
  spin: 0,
  lift: 0,
  hover: -1,
  open: false,
  px: 0,
  py: 0,
  mx: 0,
  my: 0,
  range: { start: 0, end: 1 },
}
if (typeof window !== 'undefined') {
  ;(window as unknown as Record<string, unknown>).__habiStair = stair
}

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))

/** Additive glow lands in the canvas buffer exactly as written and the browser
    reads that buffer as sRGB, so take the hex as authored rather than pushing it
    through three's linear working space. */
const glow = (hex: string) => new THREE.Color().setStyle(hex, THREE.LinearSRGBColorSpace)

/* ------------------------------------------------------------------ webgl */

/* Every actor here writes alpha 0 and sets `premultipliedAlpha`, and both halves
   are load-bearing. three takes the blend factors from the material flag, not the
   context attribute: at the default `false`, additive is
   blendFuncSeparate(SRC_ALPHA, ONE, ONE, ONE) — alpha 0 multiplies the colour
   away and the stairwell draws nothing at all. With the flag on it is
   blendFunc(ONE, ONE) on both channels, so RGB accumulates as light while alpha
   stays 0 and the browser keeps the CSS scrim underneath. Alpha 1 anywhere in
   this canvas punches a hole instead of adding a glow. */

const RAIL_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const RAIL_FRAG = /* glsl */ `
  uniform float uTime;
  uniform float uOpacity;
  uniform vec3 uA;
  uniform vec3 uB;
  varying vec2 vUv;

  void main() {
    float along = vUv.x;
    // Bands travelling up the stair.
    float f = fract(along * 7.0 - uTime * 0.05);
    float pulse = smoothstep(0.0, 0.42, f) * smoothstep(1.0, 0.55, f);
    vec3 col = mix(uA, uB, 0.5 + 0.5 * sin(along * 9.0 + uTime * 0.2));
    // Bright on the tube's axis, falling off to its silhouette, so the rail
    // reads as a filament rather than a painted pipe.
    float core = pow(1.0 - abs(vUv.y - 0.5) * 2.0, 2.0);
    float ends = smoothstep(0.0, 0.17, along) * smoothstep(1.0, 0.83, along);
    float i = (0.09 + pulse * 0.5) * uOpacity * (0.12 + core * 0.88) * ends;
    gl_FragColor = vec4(col * i, 0.0);
  }
`

const CORE_FRAG = /* glsl */ `
  uniform float uTime;
  uniform float uOpacity;
  uniform vec3 uA;
  varying vec2 vUv;

  void main() {
    float up = fract(vUv.y * 3.0 - uTime * 0.03);
    float band = smoothstep(0.0, 0.5, up) * smoothstep(1.0, 0.55, up);
    float ends = smoothstep(0.0, 0.14, vUv.y) * smoothstep(1.0, 0.86, vUv.y);
    float i = (0.006 + band * 0.03) * ends * uOpacity;
    gl_FragColor = vec4(uA * i, 0.0);
  }
`

const HALO_FRAG = /* glsl */ `
  uniform float uTime;
  uniform float uOpacity;
  uniform vec3 uA;
  uniform vec3 uB;
  varying vec2 vUv;

  void main() {
    vec2 d = (vUv - 0.5) * 2.0;
    float r = length(d);
    float wob = 1.0 + 0.05 * sin(uTime * 0.5 + d.x * 2.0);
    float g = pow(max(0.0, 1.0 - clamp(r / wob, 0.0, 1.0)), 2.4);
    // A slow ring travelling outward — light coming down the stairwell.
    float ring = exp(-pow((r - (0.55 + 0.32 * sin(uTime * 0.25))) / 0.17, 2.0));
    vec3 col = mix(uA, uB, clamp(r, 0.0, 1.0));
    vec3 rgb = (col * g * 0.62 + uA * ring * g * 0.26) * uOpacity;
    gl_FragColor = vec4(rgb, 0.0);
  }
`

const DUST_VERT = /* glsl */ `
  attribute float aSeed;
  uniform float uTime;
  uniform float uSpan;
  varying float vTw;

  void main() {
    vec3 p = position;
    float ang = atan(p.z, p.x);
    float rad = length(p.xz);
    // Motes rise and turn slowly, then wrap back to the bottom of the stairwell.
    p.y = mod(p.y + uTime * (7.0 + aSeed * 20.0) + uSpan * 0.5, uSpan) - uSpan * 0.5;
    ang += uTime * (0.02 + aSeed * 0.05);
    p.x = cos(ang) * rad;
    p.z = sin(ang) * rad;

    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = (2.4 + aSeed * 5.0) * (900.0 / max(1.0, -mv.z));
    vTw = 0.3 + 0.7 * max(0.0, sin(uTime * (0.7 + aSeed * 2.6) + aSeed * 40.0));
  }
`

const DUST_FRAG = /* glsl */ `
  uniform vec3 uColor;
  uniform float uOpacity;
  varying float vTw;

  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.08, d) * vTw * uOpacity;
    gl_FragColor = vec4(uColor * a * 0.5, 0.0);
  }
`

const STEP_VERT = /* glsl */ `
  attribute float aRad;
  attribute float aU;
  attribute float aIdx;
  varying float vRad;
  varying float vU;
  varying float vIdx;

  void main() {
    vRad = aRad;
    vU = aU;
    vIdx = aIdx;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const STEP_FRAG = /* glsl */ `
  uniform float uTime;
  uniform float uOpacity;
  uniform vec3 uA;
  uniform vec3 uB;
  varying float vRad;
  varying float vU;
  varying float vIdx;

  void main() {
    // A lit band across each tread where your foot lands, fading out before the
    // tip so the tread never ends on a hard edge.
    float nosing = smoothstep(0.1, 0.62, vRad) * (1.0 - smoothstep(0.7, 1.0, vRad));
    float side = smoothstep(0.0, 0.12, vU) * smoothstep(1.0, 0.88, vU);
    float f = fract(vIdx * 2.0 - uTime * 0.07);
    float pulse = smoothstep(0.0, 0.35, f) * smoothstep(1.0, 0.6, f);
    // Treads past the first and last case belong to the stair, not the list.
    float over = max(0.0, max(-vIdx, vIdx - 1.0));
    float alive = 1.0 - smoothstep(0.06, 0.52, over);
    float i = (0.04 + nosing * (0.2 + pulse * 0.42)) * side * alive * uOpacity;
    gl_FragColor = vec4(mix(uA, uB, nosing) * i, 0.0);
  }
`

/** Local helix point. Identical maths to the DOM card placement. */
function helixLocal(theta: number, R: number, STEP: number): [number, number, number] {
  return [R * Math.sin(theta), -(theta / ANGLE_STEP) * STEP, R * Math.cos(theta)]
}

/** World-local y of a card's base — treads and rails hang off this line. */
const baseY = (i: number, geo: Geo) => -i * geo.STEP - geo.cw * 0.62

function Helix({ geo }: { geo: Geo }) {
  const rot = useRef<THREE.Group>(null)
  const halo = useRef<THREE.Mesh>(null)
  const reduced = prefersReducedMotion()

  // Two filaments: the spiral the step fronts trace, and a handrail above it.
  // Both sit just outside the cards — anything wider sweeps across the whole
  // viewport and stops reading as a stairwell. They also run past the first and
  // last card, because at the top of the stair the camera has nothing else to
  // look at and the well has to keep going to feel like a well.
  const rails = useMemo(() => {
    const build = (radius: number, yOff: number, tube: number) => {
      const pts: THREE.Vector3[] = []
      for (let t = -TAIL; t < SPAN + TAIL; t += 0.05) {
        const [x, y, z] = helixLocal(t, radius, geo.STEP)
        pts.push(new THREE.Vector3(x, y + yOff, z))
      }
      return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 260, tube, 8, false)
    }
    const r = Math.max(1.8, geo.R * 0.01)
    // The rails hang off the tread's dropped outer edge, not its root.
    const drop = geo.STEP * 0.46 * 0.95
    return {
      nosing: build(geo.R * 1.24, -geo.cw * 0.62 - drop, r * 0.7),
      hand: build(geo.R * 1.24, -geo.cw * 0.62 - drop + geo.STEP * 0.62, r),
    }
  }, [geo])

  // One flat quad per step, fanning out past the card so it reads below it.
  // A ring segment would fight the helix angle convention, so the corners are
  // written out directly. Ghost steps run past both ends and fade out in the
  // shader on the same overhang distance.
  const steps = useMemo(() => {
    const pos: number[] = []
    const rad: number[] = []
    const u: number[] = []
    const idx: number[] = []
    const r0 = geo.R * 0.1
    const r1 = geo.R * 1.28
    const half = ANGLE_STEP * 0.46
    // A level tread seen from a level camera is a one-pixel line. Dropping the
    // outer edge gives each step a face to catch light on.
    const tilt = geo.STEP * 0.46
    const corner = (tc: number, y: number, d: number, radius: number) => {
      const [x, , z] = helixLocal(tc + d, radius, geo.STEP)
      pos.push(x, radius === r1 ? y - tilt : y, z)
      rad.push(radius === r1 ? 1 : 0)
      u.push(d < 0 ? 0 : 1)
      idx.push(tc / SPAN)
    }
    for (let i = -TAIL_STEPS; i < N + TAIL_STEPS; i++) {
      const tc = i * ANGLE_STEP
      const y = baseY(i, geo)
      corner(tc, y, -half, r0)
      corner(tc, y, half, r0)
      corner(tc, y, half, r1)
      corner(tc, y, -half, r0)
      corner(tc, y, half, r1)
      corner(tc, y, -half, r1)
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    g.setAttribute('aRad', new THREE.Float32BufferAttribute(rad, 1))
    g.setAttribute('aU', new THREE.Float32BufferAttribute(u, 1))
    g.setAttribute('aIdx', new THREE.Float32BufferAttribute(idx, 1))
    return g
  }, [geo])

  const dust = useMemo(() => {
    const count = 700
    const pos = new Float32Array(count * 3)
    const seed = new Float32Array(count)
    for (let i = 0; i < count; i++) {
      const theta = -TAIL + Math.random() * (SPAN + 2 * TAIL)
      const rad = geo.R * (0.12 + Math.random() * 1.5)
      const [x, y, z] = helixLocal(theta, rad, geo.STEP)
      pos[i * 3] = x
      pos[i * 3 + 1] = y + (Math.random() - 0.5) * geo.STEP
      pos[i * 3 + 2] = z
      seed[i] = Math.random()
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1))
    return g
  }, [geo])

  useEffect(() => {
    return () => {
      rails.nosing.dispose()
      rails.hand.dispose()
      steps.dispose()
      dust.dispose()
    }
  }, [rails, steps, dust])

  const railU = useMemo(
    () => ({
      uTime: { value: 0 },
      uOpacity: { value: 0 },
      uA: { value: glow('#d8d9e2') },
      uB: { value: glow('#8f909b') },
    }),
    [],
  )
  const noseU = useMemo(
    () => ({
      uTime: { value: 0 },
      uOpacity: { value: 0 },
      uA: { value: glow('#a9a9b4') },
      uB: { value: glow('#6d6d78') },
    }),
    [],
  )
  const stepU = useMemo(
    () => ({
      uTime: { value: 0 },
      uOpacity: { value: 0 },
      uA: { value: glow('#3a3a44') },
      uB: { value: glow('#c2c3cf') },
    }),
    [],
  )
  const coreU = useMemo(
    () => ({
      uTime: { value: 0 },
      uOpacity: { value: 0 },
      uA: { value: glow('#f0f1fa') },
    }),
    [],
  )
  const haloU = useMemo(
    () => ({
      uTime: { value: 0 },
      uOpacity: { value: 0 },
      uA: { value: glow('#74747c') },
      uB: { value: glow('#101014') },
    }),
    [],
  )
  const dustU = useMemo(
    () => ({
      uTime: { value: 0 },
      uOpacity: { value: 0 },
      uSpan: { value: geo.spanY },
      uColor: { value: glow('#e8e9f2') },
    }),
    [geo],
  )

  /* Built as objects, not as <shaderMaterial uniforms={…}>, because r3f copies
     that prop entry by entry instead of assigning it. The scalar uniforms
     become fresh {value: 0} boxes on the material and every write to the sets
     above is silently dropped — the stairwell draws six lit-looking calls of
     pure black. Handing three the uniforms object directly keeps the reference. */
  const mats = useMemo(() => {
    const additive = (
      vertexShader: string,
      fragmentShader: string,
      uniforms: Record<string, THREE.IUniform>,
      side: THREE.Side = THREE.FrontSide,
    ) =>
      new THREE.ShaderMaterial({
        vertexShader,
        fragmentShader,
        uniforms,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        premultipliedAlpha: true,
        side,
      })
    return {
      hand: additive(RAIL_VERT, RAIL_FRAG, railU, THREE.DoubleSide),
      nosing: additive(RAIL_VERT, RAIL_FRAG, noseU, THREE.DoubleSide),
      step: additive(STEP_VERT, STEP_FRAG, stepU, THREE.DoubleSide),
      dust: additive(DUST_VERT, DUST_FRAG, dustU),
      core: additive(RAIL_VERT, CORE_FRAG, coreU, THREE.DoubleSide),
      halo: additive(RAIL_VERT, HALO_FRAG, haloU),
    }
  }, [railU, noseU, stepU, dustU, coreU, haloU])

  useEffect(() => {
    return () => {
      for (const m of Object.values(mats)) m.dispose()
    }
  }, [mats])

  useFrame((state, delta) => {
    const g = rot.current
    const parent = g?.parent
    const dt = clamp(delta, 0.001, 0.05)
    const time = reduced ? 0 : state.clock.elapsedTime
    // The stairwell dims the moment a case is opened — the modal owns the frame.
    const vis = stair.open ? 0.12 : 1
    const k = Math.min(1, dt * 4)

    if (g && parent) {
      parent.position.x = THREE.MathUtils.damp(parent.position.x, geo.axisX + stair.mx, 5, dt)
      parent.position.y = THREE.MathUtils.damp(parent.position.y, stair.lift - geo.axisY - stair.my, 5, dt)
      parent.position.z = -geo.D
      g.rotation.y = -stair.spin
    }
    // The ambient glow stays anchored while the stair climbs through it.
    if (halo.current) {
      halo.current.position.x = THREE.MathUtils.damp(halo.current.position.x, geo.axisX + stair.mx * 0.4, 5, dt)
      halo.current.position.y = THREE.MathUtils.damp(halo.current.position.y, stair.my * 0.35, 5, dt)
    }

    railU.uTime.value = time
    noseU.uTime.value = time
    stepU.uTime.value = time
    coreU.uTime.value = time
    haloU.uTime.value = time
    dustU.uTime.value = time
    railU.uOpacity.value += (vis - railU.uOpacity.value) * k
    noseU.uOpacity.value += (vis - noseU.uOpacity.value) * k
    stepU.uOpacity.value += (vis - stepU.uOpacity.value) * k
    coreU.uOpacity.value += (vis - coreU.uOpacity.value) * k
    haloU.uOpacity.value += (vis * 0.85 - haloU.uOpacity.value) * k
    dustU.uOpacity.value += (vis * 0.9 - dustU.uOpacity.value) * k
  })

  return (
    <>
      <group position={[geo.axisX, -geo.axisY, -geo.D]}>
        <group ref={rot}>
          <mesh geometry={rails.hand} material={mats.hand} />
          <mesh geometry={rails.nosing} material={mats.nosing} />
          <mesh geometry={steps} material={mats.step} />
          <points geometry={dust} material={mats.dust} />
        </group>
        {/* The central column is symmetric, so it rides the stair without
            turning with it. */}
        <mesh position={[0, (SPAN / ANGLE_STEP) * geo.STEP * -0.5, -60]} material={mats.core}>
          <cylinderGeometry
            args={[Math.max(3, geo.R * 0.02), Math.max(3, geo.R * 0.02), geo.spanY, 12, 1, true]}
          />
        </mesh>
      </group>
      <mesh ref={halo} position={[geo.axisX, 0, -geo.D - geo.R * 0.9]} material={mats.halo}>
        <planeGeometry args={[geo.R * 7.5, geo.h * 2.6]} />
      </mesh>
    </>
  )
}

/* ------------------------------------------------------------------- dom */

type Card = { el: HTMLButtonElement | null; veil: HTMLDivElement | null }

export default function Work() {
  const root = useRef<HTMLElement>(null)
  const box = useRef<HTMLDivElement>(null)
  const readout = useRef<HTMLSpanElement>(null)
  const cards = useRef<Card[]>(PROJECTS.map(() => ({ el: null, veil: null })))
  const hoverAmt = useRef<number[]>(PROJECTS.map(() => 0))
  const [geo, setGeo] = useState<Geo>(() =>
    geoFor(
      typeof window === 'undefined' ? 1440 : window.innerWidth,
      typeof window === 'undefined' ? 900 : window.innerHeight,
    ),
  )
  const [live, setLive] = useState(false)
  const [open, setOpen] = useState(-1)

  // Measure the stage box itself, so CSS perspective px and camera fov agree.
  useEffect(() => {
    const el = box.current
    if (!el) return
    const m = () => setGeo(geoFor(el.clientWidth || window.innerWidth, el.clientHeight || window.innerHeight))
    m()
    const ro = new ResizeObserver(m)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  useEffect(() => {
    const el = root.current
    if (!el) return
    const ctx = gsap.context(() => {
      // A wide trigger keeps the WebGL stairwell mounted across the whole approach
      // and exit — the tight 'top top' / 'bottom bottom' boundary would leave the
      // section's first frame as a dark scrim because onEnter fires one pixel past
      // start, not at it. The progress is still computed against the tight band.
      const st = ScrollTrigger.create({
        trigger: el,
        start: 'top bottom',
        end: 'bottom top',
        onUpdate: (self) => {
          const vh = window.innerHeight
          const a = self.start + vh
          const b = self.end - vh
          stair.range.start = a
          stair.range.end = b
          stair.p = clamp((self.scroll() - a) / (b - a), 0, 1)
        },
        onToggle: (self) => setLive(self.isActive),
      })
      setLive(st.isActive)
      return () => st.kill()
    }, el)
    return () => ctx.revert()
  }, [])

  useEffect(() => {
    const move = (e: PointerEvent) => {
      stair.px = (e.clientX / window.innerWidth) * 2 - 1
      stair.py = -((e.clientY / window.innerHeight) * 2 - 1)
    }
    window.addEventListener('pointermove', move, { passive: true })
    return () => window.removeEventListener('pointermove', move)
  }, [])

  // One writer for the whole section: spin, lift, every card transform.
  const write = (dt: number) => {
    const target = stair.p * SPAN
    stair.spin = THREE.MathUtils.damp(stair.spin, target, prefersReducedMotion() ? 30 : 5.5, dt)
    stair.lift = stair.spin * (geo.STEP / ANGLE_STEP)

    stair.mx = THREE.MathUtils.damp(stair.mx, stair.px * 30, 3, dt)
    stair.my = THREE.MathUtils.damp(stair.my, stair.py * 20, 3, dt)

    let best = 0
    let bestD = 999
    for (let i = 0; i < N; i++) {
      const a = i * ANGLE_STEP - stair.spin
      const c = Math.cos(a)
      const d = Math.abs(a)
      if (d < bestD) {
        bestD = d
        best = i
      }

      const ref = cards.current[i]
      if (!ref.el) continue

      const want = stair.hover === i && !stair.open ? 1 : 0
      hoverAmt.current[i] += (want - hoverAmt.current[i]) * clamp(dt * 9, 0, 1)
      const hv = hoverAmt.current[i]

      const s = Math.sin(a)
      const x = geo.axisX + geo.R * s + stair.mx
      const y = geo.axisY + i * geo.STEP - stair.lift + stair.my
      const z = -geo.D + geo.R * c + hv * 90
      ref.el.style.transform =
        `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, ${z.toFixed(1)}px) ` +
        `rotateY(${a.toFixed(4)}rad) scale(${(1 + hv * 0.045).toFixed(3)})`

      // Facing away is handled by backface-visibility; this shapes the near side
      // so the stair recedes into the dark instead of popping out at 90°. On a
      // phone the stair is barely one card wider than the screen, so it shows one
      // step at a time and crossfades through the turn instead of stacking six.
      const face = Math.max(0, c)
      const near = clamp(1 - Math.abs(a) / 0.72, 0, 1)
      const dim = geo.narrow ? 0.04 + 0.96 * near * near : 0.2 + 0.8 * face
      ref.el.style.opacity = String(clamp(dim * (stair.open ? 0.18 : 1) + hv * 0.3, 0, 1))
      if (ref.veil) {
        ref.veil.style.opacity = String(((1 - Math.max(0, c)) * 0.85).toFixed(3))
      }
    }

    if (readout.current) {
      const t = `step ${PROJECTS[best].index} / 0${N} · ${PROJECTS[best].title}`
      if (readout.current.textContent !== t) readout.current.textContent = t
    }
  }

  useLayoutEffect(() => {
    write(0.016)
  })

  useEffect(() => {
    let last = 0
    const tick = (time: number) => {
      const dt = last ? clamp(time - last, 0.001, 0.05) : 0.016
      last = time
      write(dt)
    }
    gsap.ticker.add(tick)
    return () => {
      gsap.ticker.remove(tick)
    }
  }, [geo])

  // Opening a case stops the scroll — Lenis owns the wheel, so asking the
  // browser politely does nothing.
  useEffect(() => {
    stair.open = open >= 0
    if (open < 0) return
    const lenis = getLenis()
    lenis?.stop()
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const esc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(-1)
    }
    window.addEventListener('keydown', esc)
    return () => {
      lenis?.start()
      document.body.style.overflow = prev
      window.removeEventListener('keydown', esc)
    }
  }, [open])

  const jump = (i: number) => {
    const p = clamp((i * ANGLE_STEP) / SPAN, 0, 1)
    const y = stair.range.start + p * (stair.range.end - stair.range.start)
    const lenis = getLenis()
    if (lenis) lenis.scrollTo(y, { duration: 1.3 })
    else window.scrollTo({ top: y, behavior: prefersReducedMotion() ? 'auto' : 'smooth' })
  }

  const pick = (i: number) => {
    if (PROJECTS[i].reserved) {
      const lenis = getLenis()
      const el = document.getElementById('contact')
      if (el) {
        const y = el.getBoundingClientRect().top + window.scrollY - 40
        if (lenis) lenis.scrollTo(y, { duration: 1.6 })
        else window.scrollTo({ top: y })
      }
      return
    }
    setOpen(i)
  }

  return (
    <section ref={root} id="work" className="relative h-[380svh]">
      <div ref={box} className="sticky top-0 h-[100svh] overflow-hidden">
        {/* A near-opaque plate of ink under the stair: the fixed WebGL world
            carries a knot through this stretch, and it would read straight
            through the cards. Additive glow also needs dark behind it. */}
        <div
          aria-hidden
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(120% 85% at 66% 44%, rgba(16,16,20,0.94) 0%, rgba(10,10,12,0.975) 52%, rgba(6,6,8,0.995) 100%)',
          }}
        />

        {live && (
          <div className="pointer-events-none absolute inset-0">
            <Canvas
              camera={{ position: [0, 0, geo.P], fov: geo.fov, near: 1, far: 9000 }}
              gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
              dpr={[1, 1.5]}
            >
              <Cam fov={geo.fov} p={geo.P} />
              <Helix geo={geo} />
            </Canvas>
          </div>
        )}

        {/* Inside a preserve-3d context a container's own plane sorts IN FRONT
            of its negative-z children, so these three wrappers would swallow
            every click meant for a card. They stay pointer-transparent and only
            the buttons accept input. */}
        <div className="absolute inset-0" style={{ perspective: `${geo.P}px`, pointerEvents: 'none' }}>
          <div
            className="absolute inset-0"
            style={{ transformStyle: 'preserve-3d', pointerEvents: 'none' }}
          >
            {/* Cards carry their own axisX/axisY offset — the same numbers the
                WebGL group uses — so this stage must stay at the origin or the
                two halves of the stairwell drift apart. */}
            <div
              className="absolute inset-0"
              style={{ transformStyle: 'preserve-3d', pointerEvents: 'none' }}
            >
              {PROJECTS.map((p, i) => (
                <button
                  key={p.index}
                  type="button"
                  data-cursor-label={p.reserved ? 'claim' : 'open'}
                  aria-label={`${p.reserved ? 'reserve' : 'open case study'} — ${p.title}`}
                  onPointerEnter={() => (stair.hover = i)}
                  onPointerLeave={() => (stair.hover = -1)}
                  onFocus={() => (stair.hover = i)}
                  onBlur={() => (stair.hover = -1)}
                  onClick={() => pick(i)}
                  ref={(n) => {
                    cards.current[i].el = n
                  }}
                  style={{
                    position: 'absolute',
                    left: '50%',
                    top: '50%',
                    width: geo.cw,
                    height: geo.cw * 1.24,
                    marginLeft: -geo.cw / 2,
                    marginTop: -geo.cw * 0.62,
                    backfaceVisibility: 'hidden',
                    willChange: 'transform, opacity',
                    pointerEvents: 'auto',
                  }}
                >
                  <div
                    className="relative flex h-full w-full flex-col overflow-hidden rounded-[1.5rem] border text-left"
                    style={{
                      borderColor: p.reserved ? 'rgba(255,255,255,0.22)' : 'rgba(255,255,255,0.11)',
                      background: 'rgba(14,14,22,0.82)',
                      boxShadow: '0 30px 70px -30px rgba(0,0,0,0.9)',
                      borderStyle: p.reserved ? 'dashed' : 'solid',
                    }}
                  >
                    <div aria-hidden className="absolute inset-0" style={{ background: p.tint }} />
                    <div
                      aria-hidden
                      className="absolute inset-0 opacity-[0.35]"
                      style={{
                        backgroundImage: `repeating-linear-gradient(90deg, ${p.accent}18 0 1px, transparent 1px 15px)`,
                      }}
                    />
                    {/* Depth veil — pushed by the frame loop, not by CSS. */}
                    <div
                      ref={(n) => {
                        cards.current[i].veil = n
                      }}
                      aria-hidden
                      className="absolute inset-0 bg-[#08080a]"
                      style={{ opacity: 0 }}
                    />

                    <span
                      aria-hidden
                      className="u-display pointer-events-none absolute -right-2 -bottom-8 text-[7.5rem] leading-none"
                      style={{ color: `${p.accent}2e` }}
                    >
                      {p.index}
                    </span>

                    <div className="relative flex items-center justify-between gap-3 px-5 pt-5">
                      <span className="u-label" style={{ color: p.accent }}>
                        {p.client}
                      </span>
                      <span className="u-mono text-[0.72rem] text-white/40">{p.year}</span>
                    </div>

                    <div className="relative mt-auto px-5 pb-5">
                      <h3 className="u-display text-[1.85rem] text-white sm:text-[2.1rem]">{p.title}</h3>
                      <p className="mt-1.5 u-mono text-[0.78rem] text-white/45">{p.kind}</p>
                      <p className="mt-3 line-clamp-2 text-[0.88rem] leading-snug text-white/70">{p.blurb}</p>
                      <span
                        className="mt-4 inline-flex items-center gap-2 text-[0.8rem] font-medium"
                        style={{ color: p.accent }}
                      >
                        {p.reserved ? 'claim this step' : 'open the case'}
                        <span aria-hidden>→</span>
                      </span>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Copy keeps the left third; the stair is framed to the right of it. */}
        <div className="pointer-events-none relative z-30 flex h-full flex-col justify-between px-5 py-8 sm:px-8 sm:py-12">
          <div className={geo.narrow ? '' : 'max-w-[30rem]'}>
            <div className="flex items-center gap-4 border-t border-white/15 pt-3">
              <span className="text-[0.78rem] font-semibold tabular-nums text-iris-soft">01</span>
              <span className="h-px w-16 bg-white/15" />
              <span className="u-label text-white/45">selected work</span>
            </div>
            <h2 className="u-display mt-6 text-[clamp(2rem,4.6vw,3.6rem)] text-white">
              proof,
              <br />
              not promises.
            </h2>
            {!geo.narrow && (
              <p className="mt-5 max-w-[34ch] text-[1.02rem] leading-[1.45] font-medium text-white/60">
                Six steps, climbed in the order we made them. Everything on this
                stair was commissioned by us and built by hand — click a step to
                open it.
              </p>
            )}
          </div>

          <div className="pointer-events-auto flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
            <div className="flex items-center gap-2">
              {PROJECTS.map((p, i) => (
                <button
                  key={p.index}
                  type="button"
                  onClick={() => jump(i)}
                  aria-label={`Go to step ${p.index}, ${p.title}`}
                  data-cursor-label="climb"
                  className="group flex h-9 items-end justify-center"
                  style={{ width: 26 }}
                >
                  <span
                    className="block w-full origin-bottom rounded-full bg-white/25 transition-all duration-300 group-hover:bg-white/60"
                    style={{ height: i === 0 ? 12 : 6, opacity: 0.9 }}
                  />
                </button>
              ))}
              <span ref={readout} className="u-mono ml-3 text-[0.74rem] text-white/40">
                step 01 / 0{N} · habi
              </span>
            </div>
            <span className="u-label hidden text-white/35 sm:inline">
              scroll to climb · <span className="text-white/55">click a step</span> ↓
            </span>
          </div>
        </div>
      </div>

      {open >= 0 && (
        <CasePanel
          p={PROJECTS[open]}
          onClose={() => setOpen(-1)}
          onNext={() => setOpen((open + 1) % (N - 1))}
        />
      )}
    </section>
  )
}

/** Keep the projection honest when the viewport changes after mount. The eye
    has to sit exactly P in front of the z=0 plane — the same distance CSS
    perspective puts the viewer — or the WebGL helix and the DOM cards land in
    different spaces. */
function Cam({ fov, p }: { fov: number; p: number }) {
  useFrame(({ camera }) => {
    const c = camera as THREE.PerspectiveCamera
    c.position.z = p
    if (c.fov !== fov) {
      c.fov = fov
      c.updateProjectionMatrix()
    }
  })
  return null
}

function CasePanel({ p, onClose, onNext }: { p: Project; onClose: () => void; onNext: () => void }) {
  const panel = useRef<HTMLDivElement>(null)
  const close = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const el = panel.current
    if (!el) return
    close.current?.focus()
    if (prefersReducedMotion()) return
    const anim = gsap.fromTo(
      el,
      { y: 34, opacity: 0, filter: 'blur(10px)' },
      { y: 0, opacity: 1, filter: 'blur(0px)', duration: 0.8, ease: 'power4.out' },
    )
    return () => {
      anim.kill()
      gsap.set(el, { clearProps: 'all' })
    }
  }, [p.index])

  return (
    <div className="fixed inset-0 z-[75]" role="dialog" aria-modal="true" aria-label={`${p.title} case study`}>
      <button
        type="button"
        aria-label="Close case study"
        onClick={onClose}
        className="absolute inset-0 bg-[#08080a]/80 backdrop-blur-xl"
        style={{ animation: 'habi-fade 0.5s ease both' }}
      />
      <div className="absolute inset-0 flex items-start justify-center overflow-y-auto px-4 py-16 sm:items-center sm:py-20">
        <div
          ref={panel}
          className="relative w-full max-w-[58rem] overflow-hidden rounded-[1.75rem] border border-white/12 bg-surface"
          style={{ boxShadow: '0 60px 140px -50px rgba(0,0,0,0.95)' }}
        >
          <div aria-hidden className="absolute inset-x-0 top-0 h-40 opacity-70" style={{ background: p.tint }} />
          <div className="relative flex gap-3 px-6 pt-6 sm:px-10 sm:pt-9">
            <span className="u-label" style={{ color: p.accent }}>
              {p.index} · {p.kind}
            </span>
            <span className="u-mono ml-auto text-[0.74rem] text-white/40">{p.year}</span>
            <button
              ref={close}
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="grid h-9 w-9 place-items-center rounded-full border border-white/15 text-white/70 transition-colors hover:border-white/40 hover:text-white"
            >
              ✕
            </button>
          </div>

          <div className="relative px-6 pb-8 pt-4 sm:px-10 sm:pb-10">
            <h3 className="u-display text-[clamp(2.2rem,6vw,4rem)] text-white">{p.title}</h3>
            <p className="mt-4 max-w-[54ch] text-lede leading-[1.35] font-medium text-white/70">{p.blurb}</p>

            <div className="mt-7 grid gap-6 sm:grid-cols-[minmax(0,1fr)_auto] sm:gap-10">
              <div className="space-y-4">
                {p.detail.map((para) => (
                  <p key={para.slice(0, 24)} className="max-w-[62ch] text-[0.96rem] leading-[1.65] text-white/60">
                    {para}
                  </p>
                ))}
              </div>
              <dl className="flex flex-row flex-wrap gap-x-8 gap-y-4 sm:w-[13rem] sm:flex-col sm:gap-3">
                {p.stats.map((s) => (
                  <div key={s.k}>
                    <dt className="u-label text-white/35">{s.k}</dt>
                    <dd className="mt-1 u-mono text-[0.86rem] text-white/75">{s.v}</dd>
                  </div>
                ))}
              </dl>
            </div>

            <div className="mt-8 flex flex-wrap gap-2">
              {p.disciplines.map((d) => (
                <span
                  key={d}
                  className="rounded-full border px-3 py-1 text-[0.75rem] text-white/60"
                  style={{ borderColor: `${p.accent}44` }}
                >
                  {d}
                </span>
              ))}
            </div>

            <div className="mt-9 flex items-center justify-between gap-4 border-t border-white/12 pt-5">
              <button
                type="button"
                onClick={onClose}
                className="text-[0.9rem] font-medium text-white/55 transition-colors hover:text-white"
              >
                ← back to the stair
              </button>
              <button
                type="button"
                onClick={onNext}
                data-cursor-label="next"
                className="inline-flex items-center gap-2 rounded-full bg-ink px-6 py-3 text-[0.88rem] font-medium text-bg transition-transform active:scale-95"
              >
                next step →
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
