import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { prefersReducedMotion } from '../lib/anim'
import { quality, autoDowngrade } from '../lib/quality'
import { RevealLines } from './Reveal'

gsap.registerPlugin(ScrollTrigger)

/**
 * The dive.
 *
 * You are not flying a camera. You are following a rabbit.
 *
 * It tumbles through open space toward a black hole that is not a model but a
 * point mass: a post pass ray-marches bent light around it, so the accretion
 * disk, the photon ring and the lensed halo above and below are the same
 * physics that put them on screen in Interstellar — geodesic deflection, a
 * thin equatorial disk, Doppler beaming on the approaching side. The rabbit
 * falls in, stretches, and comes out the other side into a chain of places:
 * a backrooms hallway it runs down, a moon it skims, a banded gas giant it
 * drifts past, a ringed one to finish. Each gate between them is a warp.
 *
 * Nothing answers to the pointer. You watch it happen, the way you watch a
 * film.
 *
 * Performance is the reason the earlier version "failed": every environment
 * was mounted for the whole dive and the frame budget died. Now each stage
 * owns the scene graph only while scroll is inside it, and the lens + bloom
 * passes switch themselves off outside the hole.
 */

const dive = { fall: 0, warp: 0, aber: 0, flash: 0, lens: 0 }
if (typeof window !== 'undefined') {
  ;(window as unknown as Record<string, unknown>).__habiDive = dive
}

/* — stage map: where each environment lives along the fall — */

const ST = {
  approachEnd: 0.34,
  gate1: [0.34, 0.42] as const,
  hall: [0.42, 0.6] as const,
  gate2: [0.6, 0.65] as const,
  moon: [0.65, 0.76] as const,
  gate3: [0.76, 0.81] as const,
  jup: [0.81, 0.9] as const,
  gate4: [0.9, 0.94] as const,
  sat: [0.94, 1] as const,
}

const band = (f: number, [a, b]: readonly [number, number]) =>
  THREE.MathUtils.smoothstep(f, a, a + (b - a) * 0.25) *
  (1 - THREE.MathUtils.smoothstep(f, b - (b - a) * 0.25, b))

/* — the flight path: authored keyframes so stages land where I say — */

const KEY: Array<{ f: number; p: [number, number, number] }> = [
  { f: 0.0, p: [0, 14, 250] },
  { f: 0.08, p: [0, 8, 150] },
  { f: 0.18, p: [0, 3, 70] },
  { f: 0.28, p: [0, 1, 26] },
  { f: 0.36, p: [0, 0, 2] },
  { f: 0.42, p: [0, 0.2, -60] },
  { f: 0.47, p: [1.2, 0.2, -140] },
  { f: 0.52, p: [-1.0, 0.2, -230] },
  { f: 0.56, p: [1.0, 0.2, -320] },
  { f: 0.6, p: [0, 0.2, -420] },
  { f: 0.65, p: [0, 2, -480] },
  { f: 0.7, p: [4, 5, -540] },
  { f: 0.76, p: [-2, 8, -600] },
  { f: 0.81, p: [-6, 7, -680] },
  { f: 0.86, p: [-10, 8, -740] },
  { f: 0.9, p: [-6, 6, -800] },
  { f: 0.94, p: [0, 4, -880] },
  { f: 0.97, p: [4, 2, -930] },
  { f: 1.0, p: [0, 0, -980] },
]

const CURVE = new THREE.CatmullRomCurve3(KEY.map((k) => new THREE.Vector3(...k.p)))
const KF = KEY.map((k) => k.f)

function curveT(f: number) {
  const x = THREE.MathUtils.clamp(f, 0, 1)
  let i = 0
  while (i < KF.length - 2 && KF[i + 1] < x) i++
  const span = Math.max(1e-5, KF[i + 1] - KF[i])
  const local = THREE.MathUtils.clamp((x - KF[i]) / span, 0, 1)
  return (i + local) / (KEY.length - 1)
}

const _p = new THREE.Vector3()
const _t = new THREE.Vector3()
function pathAt(f: number, out: THREE.Vector3, tan?: THREE.Vector3) {
  const t = curveT(f)
  CURVE.getPoint(t, out)
  if (tan) CURVE.getTangent(t, tan)
  return out
}

/* — pass 1: gravitational lensing + accretion disk — */

const LensShader = {
  uniforms: {
    tDiffuse: { value: null as THREE.Texture | null },
    uProjInv: { value: new THREE.Matrix4() },
    uCamWorld: { value: new THREE.Matrix4() },
    uViewProj: { value: new THREE.Matrix4() },
    uHole: { value: new THREE.Vector3() },
    uN: { value: new THREE.Vector3(0, 1, 0) },
    uT: { value: new THREE.Vector3(1, 0, 0) },
    uB: { value: new THREE.Vector3(0, 0, 1) },
    uRs: { value: 26 },
    uRin: { value: 40 },
    uRout: { value: 150 },
    uLens: { value: 0 },
    uTime: { value: 0 },
    uSteps: { value: 40 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform mat4 uProjInv;
    uniform mat4 uCamWorld;
    uniform mat4 uViewProj;
    uniform vec3 uHole;
    uniform vec3 uN;
    uniform vec3 uT;
    uniform vec3 uB;
    uniform float uRs;
    uniform float uRin;
    uniform float uRout;
    uniform float uLens;
    uniform float uTime;
    uniform float uSteps;
    varying vec2 vUv;

    vec3 diskColor(float r, float ang) {
      float t = clamp((r - uRin) / (uRout - uRin), 0.0, 1.0);
      vec3 hot  = vec3(1.00, 0.95, 0.84);
      vec3 mid  = vec3(1.00, 0.63, 0.28);
      vec3 cold = vec3(0.52, 0.15, 0.07);
      vec3 c = mix(hot, mid, smoothstep(0.0, 0.42, t));
      c = mix(c, cold, smoothstep(0.42, 1.0, t));
      float w1 = sin(ang * 3.0 - r * 0.30 + uTime * 0.5) * 0.5 + 0.5;
      float w2 = sin(ang * 8.0 + r * 0.70 - uTime * 0.8) * 0.5 + 0.5;
      float dens = 0.70 + 0.30 * (w1 * 0.62 + w2 * 0.38);
      float fall = pow(1.0 - t, 1.7) * 2.1 + 0.09;
      return c * dens * fall;
    }

    void main() {
      vec2 uv = vUv;
      vec3 col;

      if (uLens < 0.002) {
        col = texture2D(tDiffuse, uv).rgb;
      } else {
        vec4 ndc = vec4(uv * 2.0 - 1.0, -1.0, 1.0);
        vec4 vp = uProjInv * ndc;
        vec3 rd = normalize((uCamWorld * vec4(vp.xyz / vp.w, 0.0)).xyz);
        vec3 ro = uCamWorld[3].xyz;

        vec3 p = ro;
        vec3 d = rd;
        vec3 acc = vec3(0.0);
        bool horizon = false;
        float prevH = dot(ro - uHole, uN);
        int steps = int(uSteps);

        for (int i = 0; i < 64; i++) {
          if (i >= steps) break;
          vec3 rel = p - uHole;
          float r = length(rel);
          if (r < uRs) { horizon = true; break; }
          if (r > uRout * 5.0) break;

          float dt = clamp(r * 0.24, uRs * 0.22, uRout * 0.45);
          vec3 h = cross(rel, d);
          float h2 = dot(h, h);
          vec3 accel = (-1.5 * h2 / pow(r, 5.0)) * rel;
          vec3 dNew = normalize(d + accel * dt);
          vec3 pNew = p + dNew * dt;

          float hgt = dot(pNew - uHole, uN);
          if (prevH * hgt < 0.0) {
            float fr = prevH / (prevH - hgt);
            vec3 pc = mix(p, pNew, fr);
            vec3 relc = pc - uHole;
            vec3 flat = relc - uN * dot(relc, uN);
            float rr = length(flat);
            if (rr > uRin && rr < uRout) {
              vec3 radial = flat / rr;
              float ang = atan(dot(radial, uB), dot(radial, uT));
              vec3 emis = diskColor(rr, ang);
              // Doppler beaming: the approaching limb of the disk is brighter.
              vec3 v = normalize(cross(uN, radial)) * 0.55;
              float dop = 1.0 / (1.0 - dot(v, -dNew) * 0.72);
              emis *= clamp(pow(dop, 2.4), 0.25, 4.0) * 0.55 + 0.55;
              // Gravitational dimming right at the inner edge.
              emis *= smoothstep(uRin * 0.9, uRin * 1.6, rr) * 0.75 + 0.25;
              acc += emis;
            }
          }
          prevH = hgt;
          p = pNew;
          d = dNew;
        }

        vec3 bg;
        if (horizon) {
          bg = vec3(0.0);
        } else {
          vec4 clip = uViewProj * vec4(d, 0.0);
          vec2 buv = clip.xy / clip.w * 0.5 + 0.5;
          bool ok = clip.w > 0.0 && buv.x > 0.0 && buv.x < 1.0 && buv.y > 0.0 && buv.y < 1.0;
          bg = ok ? texture2D(tDiffuse, buv).rgb : vec3(0.0);
        }
        col = bg + acc * uLens;
      }

      gl_FragColor = vec4(col, 1.0);
    }
  `,
}

/* — pass 2: screen-space gravity (pinch, swirl, chromatic split, grain) — */

const WarpShader = {
  uniforms: {
    tDiffuse: { value: null as THREE.Texture | null },
    uTime: { value: 0 },
    uWarp: { value: 0 },
    uAber: { value: 0 },
    uFlash: { value: 0 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uTime;
    uniform float uWarp;
    uniform float uAber;
    uniform float uFlash;
    varying vec2 vUv;

    void main() {
      vec2 c = vUv - 0.5;
      float r = length(c);

      float k = 1.0 + uWarp * r * r * 2.4;
      vec2 uv = 0.5 + c * k;

      float a = uWarp * 0.30 * (1.0 - smoothstep(0.0, 0.75, r));
      float s = sin(a);
      float co = cos(a);
      uv = 0.5 + mat2(co, -s, s, co) * (uv - 0.5);

      vec2 dir = c / max(r, 1e-5);
      float ab = uAber * (0.0015 + 0.011 * r);
      vec3 col;
      col.r = texture2D(tDiffuse, uv + dir * ab).r;
      col.g = texture2D(tDiffuse, uv).g;
      col.b = texture2D(tDiffuse, uv - dir * ab).b;

      float v = smoothstep(0.98, 0.30, r);
      col *= mix(1.0, v, clamp(abs(uWarp) * 1.4, 0.0, 0.85));

      col = mix(col, vec3(0.76, 0.72, 1.0), uFlash);

      float g = fract(sin(dot(vUv + fract(uTime), vec2(12.9898, 78.233))) * 43758.5453);
      col += (g - 0.5) * 0.028;

      gl_FragColor = vec4(col, 1.0);
    }
  `,
}

function Effects() {
  const gl = useThree((s) => s.gl)
  const scene = useThree((s) => s.scene)
  const camera = useThree((s) => s.camera)
  const size = useThree((s) => s.size)

  const rig = useMemo(() => {
    const composer = new EffectComposer(gl)
    composer.addPass(new RenderPass(scene, camera))
    const lens = new ShaderPass(LensShader)
    composer.addPass(lens)
    const bloom = new UnrealBloomPass(new THREE.Vector2(512, 512), 0.85, 0.55, 0.62)
    composer.addPass(bloom)
    const warp = new ShaderPass(WarpShader)
    composer.addPass(warp)
    return { composer, lens, bloom, warp }
  }, [gl, scene, camera])

  useEffect(() => {
    rig.composer.setSize(size.width, size.height)
  }, [rig, size])

  useEffect(() => () => rig.composer.dispose(), [rig])

  useFrame((state) => {
    const cam = state.camera
    const u = rig.lens.uniforms
    u.uTime.value = state.clock.elapsedTime
    u.uLens.value = dive.lens
    u.uSteps.value = quality.tier === 'cinematic' ? 44 : 30
    u.uProjInv.value.copy(cam.projectionMatrixInverse)
    u.uCamWorld.value.copy(cam.matrixWorld)
    u.uViewProj.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)

    rig.bloom.enabled = dive.lens > 0.02 || dive.flash > 0.02
    rig.bloom.strength = 0.55 + dive.lens * 0.5 + dive.flash * 0.8

    const w = rig.warp.uniforms
    w.uTime.value = state.clock.elapsedTime
    w.uWarp.value = dive.warp
    w.uAber.value = dive.aber
    w.uFlash.value = dive.flash

    rig.composer.render()
  }, 1)

  return null
}

/** Cheap stand-in hole for the tier that skips post-processing. */
function HoleFallback() {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: /* glsl */ `
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: /* glsl */ `
          varying vec2 vUv;
          uniform float uI;
          void main() {
            vec2 c = (vUv - 0.5) * vec2(1.0, 2.6);
            float r = length(c) * 2.0;
            float shadow = 1.0 - smoothstep(0.16, 0.2, length(vUv - 0.5) * 2.0);
            float disk = smoothstep(0.9, 0.55, abs(r - 0.62)) * 0.9;
            float halo = pow(max(0.0, 1.0 - r), 3.0) * 0.5;
            vec3 col = vec3(1.0, 0.72, 0.4) * (disk + halo) * uI;
            gl_FragColor = vec4(col * (1.0 - shadow * 0.9), 0.0);
          }
        `,
        uniforms: { uI: { value: 1 } },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        premultipliedAlpha: true,
      }),
    [],
  )
  useEffect(() => () => mat.dispose(), [mat])
  const ref = useRef<THREE.Mesh>(null)

  useFrame((state) => {
    const m = ref.current
    if (!m) return
    m.quaternion.copy(state.camera.quaternion)
    mat.uniforms.uI.value = dive.lens
  })

  return (
    <mesh ref={ref} position={[0, 0, 0]} material={mat}>
      <planeGeometry args={[320, 320]} />
    </mesh>
  )
}

function PerfWatch() {
  const frames = useRef(0)
  const t0 = useRef(0)
  const done = useRef(false)

  useFrame((state) => {
    if (done.current) return
    if (!t0.current) t0.current = state.clock.elapsedTime
    frames.current++
    const dt = state.clock.elapsedTime - t0.current
    if (dt > 2.5) {
      done.current = true
      if (frames.current / dt < 20) autoDowngrade()
    }
  })

  return null
}

/* — starfield that stretches into streaks as the warp builds — */

const STAR_VERT = /* glsl */ `
  attribute vec3 aDir;
  attribute vec2 aT;
  attribute float aSeed;
  uniform float uWarp;
  uniform float uFall;
  varying float vA;
  void main() {
    vec3 p = position;
    float tail = 0.02 + uWarp * (2.5 + aSeed * 6.0) + uFall * 0.4;
    vec3 a = p - aDir * tail;
    vec3 b = p + aDir * tail;
    vec3 pos = mix(a, b, aT.y);
    vec4 mv = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mv;
    vA = 0.35 + 0.65 * aSeed;
  }
`

const STAR_FRAG = /* glsl */ `
  varying float vA;
  void main() {
    gl_FragColor = vec4(vec3(0.82, 0.84, 1.0) * vA, 0.0);
  }
`

function Starfield({ count }: { count: number }) {
  const geo = useMemo(() => {
    const N = count
    const pos = new Float32Array(N * 2 * 3)
    const dir = new Float32Array(N * 2 * 3)
    const t = new Float32Array(N * 2 * 2)
    const seed = new Float32Array(N * 2)
    let i = 0
    for (let n = 0; n < N; n++) {
      const x = (Math.random() - 0.5) * 260
      const y = (Math.random() - 0.5) * 180
      const z = 320 - Math.random() * 1180
      const d = new THREE.Vector3(x, y, 0).normalize()
      const s = Math.random()
      for (let e = 0; e < 2; e++) {
        pos[i * 3] = x
        pos[i * 3 + 1] = y
        pos[i * 3 + 2] = z
        dir[i * 3] = d.x
        dir[i * 3 + 1] = d.y
        dir[i * 3 + 2] = d.z
        t[i * 2] = e === 0 ? 1 : 0
        t[i * 2 + 1] = e === 0 ? 0 : 1
        seed[i] = s
        i++
      }
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    g.setAttribute('aDir', new THREE.BufferAttribute(dir, 3))
    g.setAttribute('aT', new THREE.BufferAttribute(t, 2))
    g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1))
    return g
  }, [count])

  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: STAR_VERT,
        fragmentShader: STAR_FRAG,
        uniforms: { uWarp: { value: 0 }, uFall: { value: 0 } },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        premultipliedAlpha: true,
      }),
    [],
  )
  useEffect(() => () => {
    geo.dispose()
    mat.dispose()
  }, [geo, mat])

  useFrame(() => {
    mat.uniforms.uWarp.value = Math.max(0, dive.warp) * 0.9 + dive.fall * 0.15
    mat.uniforms.uFall.value = dive.fall
  })

  return <lineSegments geometry={geo} material={mat} frustumCulled={false} />
}

/* — helpers — */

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

function glow(root: THREE.Object3D, intensity = 1.5) {
  root.traverse((o) => {
    const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined
    if (!m || !m.isMeshStandardMaterial) return
    if (m.map && !m.emissiveMap) m.emissiveMap = m.map
    m.emissive = m.emissive ?? new THREE.Color('#ffffff')
    if (m.emissive.getHex() === 0) m.emissive.set('#ffffff')
    m.emissiveIntensity = intensity
    m.needsUpdate = true
  })
}

/* — the rabbit: a procedural rig out of three loose meshes — */

type BunnyRig = {
  root: THREE.Group
  head: THREE.Group
  body: THREE.Group
}

function rigBunny(scene: THREE.Object3D): BunnyRig {
  const src = scene.clone(true)
  src.updateMatrixWorld(true)

  const root = new THREE.Group()
  const head = new THREE.Group()
  const body = new THREE.Group()
  root.add(head, body)

  const headMeshes: THREE.Mesh[] = []
  src.traverse((o) => {
    const mesh = o as THREE.Mesh
    if (!mesh.isMesh) return
    const mat = mesh.material as THREE.Material & { fog?: boolean }
    mat.fog = false
    const name = mat.name ?? ''
    const clone = new THREE.Mesh(mesh.geometry, mat)
    clone.matrix.copy(mesh.matrixWorld)
    clone.matrixAutoUpdate = false
    if (name.includes('Head')) headMeshes.push(clone)
    else body.add(clone)
  })

  // Pivot the head at its base so it can look around like a neck allows.
  const box = new THREE.Box3()
  headMeshes.forEach((m) => box.expandByObject(m))
  const pivot = new THREE.Vector3(
    (box.min.x + box.max.x) / 2,
    box.min.y + (box.max.y - box.min.y) * 0.18,
    (box.min.z + box.max.z) / 2,
  )
  const back = new THREE.Matrix4().makeTranslation(-pivot.x, -pivot.y, -pivot.z)
  headMeshes.forEach((m) => {
    m.matrix.premultiply(back)
    head.add(m)
  })
  head.position.copy(pivot)

  return { root, head, body }
}

/**
 * The protagonist. It leads the camera down the path and reacts: tumbling and
 * curling on the way in, stretching into a thread at the horizon, hopping down
 * the hallway, drifting weightless over the moon.
 */
function Bunny() {
  const { scene } = useGLTF('/models/bloody_bunny.glb', '/draco/')
  const rig = useMemo(() => rigBunny(scene), [scene])
  const pos = useMemo(() => new THREE.Vector3(), [])
  const tan = useMemo(() => new THREE.Vector3(), [])
  const side = useMemo(() => new THREE.Vector3(), [])
  const up = useMemo(() => new THREE.Vector3(0, 1, 0), [])
  const quat = useMemo(() => new THREE.Quaternion(), [])
  const m4 = useMemo(() => new THREE.Matrix4(), [])
  const ahead = useMemo(() => new THREE.Vector3(), [])

  useFrame((state) => {
    const f = dive.fall
    const t = state.clock.elapsedTime

    // How far ahead of the camera the rabbit rides, per stage.
    const lead =
      0.03 +
      band(f, ST.hall) * 0.022 +
      band(f, ST.moon) * -0.012 +
      band(f, ST.jup) * -0.008
    pathAt(f + lead, pos, tan)

    // Lateral drift so it is never dead-centre.
    side.crossVectors(tan, up).normalize()
    const lat = Math.sin(f * 22) * 0.6 + Math.sin(f * 7.3) * 0.9
    pos.addScaledVector(side, lat * (0.4 + band(f, ST.moon) * 1.4))

    const hall = band(f, ST.hall)
    const moon = band(f, ST.moon)
    const approach = 1 - THREE.MathUtils.smoothstep(f, 0.3, 0.4)

    // Hopping gait in the hallway; weightless bob elsewhere.
    const hop = Math.abs(Math.sin(t * 7.5)) * 0.34 * hall
    const drift = Math.sin(t * 1.3) * 0.22 * (1 - hall)
    pos.y += hop + drift - 0.55 * approach

    rig.root.position.copy(pos)

    // Orientation: head first down the fall, upright to run, relaxed to drift.
    m4.lookAt(pos, ahead.copy(pos).add(tan), up)
    quat.setFromRotationMatrix(m4)
    rig.root.quaternion.slerp(quat, 0.2)
    rig.root.rotateX(-0.5 * approach + 0.34 * hall + 0.2 * moon)
    rig.root.rotateZ(Math.sin(t * (hall > 0.5 ? 7.5 : 1.1)) * (0.1 + 0.5 * approach))

    // Tumble on the way in.
    if (approach > 0.01) rig.root.rotateY(t * 0.5 * approach)

    // Spaghettification: the fall axis is the rabbit's local z, so stretch
    // there and thin across — tidal forces, not a squash.
    const tide =
      THREE.MathUtils.smoothstep(f, 0.26, 0.37) * (1 - THREE.MathUtils.smoothstep(f, 0.4, 0.46))
    const along = 1 + tide * 2.6
    const across = 1 / (1 + tide * 1.15)
    rig.root.scale.set(across, across, along)

    // Reaction: head whips back as gravity takes it, bobs with the hop.
    rig.head.rotation.x =
      -0.55 * tide + Math.sin(t * 7.5 + 1.2) * 0.1 * hall + Math.sin(t * 0.9) * 0.06
    rig.head.rotation.z = Math.sin(t * 0.7) * 0.09

    rig.root.visible = f < 0.985
  })

  return <primitive object={rig.root} />
}

/* — the backrooms hallway: one shell, all shading in the fragment — */

const HALL_VERT = /* glsl */ `
  varying vec3 vW;
  varying vec3 vN;
  void main() {
    vec4 w = modelMatrix * vec4(position, 1.0);
    vW = w.xyz;
    vN = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`

const HALL_FRAG = /* glsl */ `
  varying vec3 vW;
  varying vec3 vN;
  uniform float uTime;

  float hash(float n) { return fract(sin(n) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p); vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(dot(i, vec2(127.1, 311.7))), hash(dot(i + vec2(1, 0), vec2(127.1, 311.7))), f.x),
      mix(hash(dot(i + vec2(0, 1), vec2(127.1, 311.7))), hash(dot(i + vec2(1, 1), vec2(127.1, 311.7))), f.x),
      f.y);
  }
  float fbm(vec2 p) {
    float v = 0.0; float a = 0.5;
    for (int i = 0; i < 4; i++) { v += a * noise(p); p *= 2.03; a *= 0.5; }
    return v;
  }

  void main() {
    vec3 n = normalize(vN);
    float seg = 24.0;
    float k = floor(vW.z / seg);

    // A failing ballast: each light panel flickers on its own hash.
    float flick = 0.72 + 0.28 * step(0.25, hash(k * 7.3 + floor(uTime * 9.0) * 0.37));

    // Light pools from the two nearest ceiling panels.
    float pool = 0.0;
    for (int i = -1; i <= 1; i++) {
      float kk = k + float(i);
      vec2 c = vec2(0.0, kk * seg + seg * 0.5);
      float d = length(vec2(vW.x, vW.z) - c);
      float on = 0.6 + 0.4 * step(0.25, hash(kk * 7.3 + floor(uTime * 9.0) * 0.37));
      pool += exp(-d * d * 0.006) * on;
    }
    pool *= flick;

    vec3 col;
    if (n.y > 0.5) {
      // Damp carpet: mottled, darker in the middle of the run.
      float g = fbm(vW.xz * 0.9);
      col = mix(vec3(0.16, 0.13, 0.09), vec3(0.30, 0.25, 0.16), g);
      col *= 0.35 + pool * 0.85;
    } else if (n.y < -0.5) {
      // Ceiling tiles with the light panel in the middle of each bay.
      float inPanel = step(abs(vW.x), 1.1) * step(abs(fract(vW.z / seg) - 0.5), 0.18);
      col = vec3(0.10, 0.10, 0.09) * (0.4 + pool * 0.3);
      col += vec3(1.0, 0.93, 0.78) * inPanel * flick * 2.4;
    } else {
      // Wallpaper: sickly yellow, vertical stripe, grime, a dark skirting.
      float stripe = 0.5 + 0.5 * sin(vW.z * 6.0 + vW.x * 2.0);
      float grime = fbm(vec2(vW.z * 0.35, vW.y * 0.8));
      col = mix(vec3(0.42, 0.35, 0.16), vec3(0.55, 0.47, 0.24), stripe * 0.5 + grime * 0.5);
      col *= 0.55 + 0.45 * smoothstep(-2.0, 1.6, vW.y);
      col = mix(col, vec3(0.06, 0.05, 0.04), smoothstep(-1.5, -2.0, vW.y));
      // Doorways: some bays have a dark opening.
      float door = step(hash(k * 3.1), 0.55)
        * step(abs(fract(vW.z / seg) - 0.5), 0.16)
        * step(vW.y, 0.9) * step(-1.9, vW.y);
      col = mix(col, vec3(0.02, 0.02, 0.02), door);
      col *= 0.4 + pool * 0.9;
    }

    // Distance haze so the corridor never quite ends.
    float depth = clamp((vW.z + 60.0) / -380.0, 0.0, 1.0);
    col = mix(col, vec3(0.02, 0.02, 0.02), smoothstep(0.35, 1.0, depth));

    gl_FragColor = vec4(col, 1.0);
  }
`

function Hallway() {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: HALL_VERT,
        fragmentShader: HALL_FRAG,
        uniforms: { uTime: { value: 0 } },
        side: THREE.DoubleSide,
      }),
    [],
  )
  useEffect(() => () => mat.dispose(), [mat])

  useFrame((state) => {
    mat.uniforms.uTime.value = state.clock.elapsedTime
  })

  const geo = useMemo(() => {
    const L = 400
    const W = 8
    const H = 4.2
    const g = new THREE.BufferGeometry()
    const parts: THREE.BufferGeometry[] = []

    const floor = new THREE.PlaneGeometry(W, L)
    floor.rotateX(-Math.PI / 2)
    floor.translate(0, -2, -60 - L / 2)
    parts.push(floor)

    const ceil = new THREE.PlaneGeometry(W, L)
    ceil.rotateX(Math.PI / 2)
    ceil.translate(0, H - 2, -60 - L / 2)
    parts.push(ceil)

    const wl = new THREE.PlaneGeometry(L, H)
    wl.rotateY(Math.PI / 2)
    wl.translate(-W / 2, H / 2 - 2, -60 - L / 2)
    parts.push(wl)

    const wr = new THREE.PlaneGeometry(L, H)
    wr.rotateY(-Math.PI / 2)
    wr.translate(W / 2, H / 2 - 2, -60 - L / 2)
    parts.push(wr)

    // Merge by hand: same attribute layout (position, normal, uv).
    let total = 0
    parts.forEach((p) => (total += p.attributes.position.count))
    const pos = new Float32Array(total * 3)
    const nor = new Float32Array(total * 3)
    let o = 0
    parts.forEach((p) => {
      pos.set(p.attributes.position.array as Float32Array, o * 3)
      nor.set(p.attributes.normal.array as Float32Array, o * 3)
      o += p.attributes.position.count
    })
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    g.setAttribute('normal', new THREE.BufferAttribute(nor, 3))
    parts.forEach((p) => p.dispose())
    return g
  }, [])

  useEffect(() => () => geo.dispose(), [geo])

  return <mesh geometry={geo} material={mat} frustumCulled={false} />
}

/* — the moon, and a procedural banded gas giant — */

function Moon() {
  const { scene } = useGLTF('/models/moon.glb', '/draco/')
  const fitted = useMemo(() => {
    const f = fit(scene, 420)
    f.traverse((o) => {
      const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined
      if (m && m.isMeshStandardMaterial) {
        m.roughness = 1
        m.metalness = 0
        m.fog = false
      }
    })
    return f
  }, [scene])
  const ref = useRef<THREE.Group>(null)
  useFrame((_, delta) => {
    if (ref.current) ref.current.rotation.y += delta * 0.008
  })
  return (
    <group ref={ref} position={[0, -262, -545]}>
      <primitive object={fitted} />
    </group>
  )
}

const GIANT_FRAG = /* glsl */ `
  varying vec3 vN;
  varying vec3 vW;
  uniform float uTime;
  uniform vec3 uSun;
  uniform float uSeed;

  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p); vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x),
               mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  float fbm(vec2 p) {
    float v = 0.0; float a = 0.5;
    for (int i = 0; i < 5; i++) { v += a * noise(p); p *= 2.11; a *= 0.5; }
    return v;
  }

  void main() {
    vec3 n = normalize(vN);
    float lat = asin(clamp(n.y, -1.0, 1.0));
    float lon = atan(n.z, n.x);

    // Bands: latitude stretched by slow zonal flow.
    float flow = uTime * 0.012 + uSeed;
    float warp = fbm(vec2(lon * 2.0 + flow, lat * 6.0)) * 0.5;
    float b = lat * 9.0 + warp * 2.2 + fbm(vec2(lon * 5.0, lat * 14.0)) * 0.8;
    float stripe = sin(b * 3.14159) * 0.5 + 0.5;

    vec3 cream = vec3(0.86, 0.76, 0.60);
    vec3 rust  = vec3(0.62, 0.34, 0.20);
    vec3 pale  = vec3(0.93, 0.89, 0.80);
    vec3 col = mix(rust, cream, stripe);
    col = mix(col, pale, smoothstep(0.6, 0.95, stripe) * 0.6);

    // The great red spot: a sheared vortex at one latitude.
    vec2 sp = vec2((lon - 1.1) * 1.6, (lat + 0.32) * 4.2);
    float d = length(sp);
    float swirl = fbm(sp * 3.0 + vec2(uTime * 0.05, 0.0));
    float spot = smoothstep(0.55, 0.2, d + swirl * 0.12);
    col = mix(col, vec3(0.72, 0.26, 0.16), spot * 0.85);

    // Lighting: hard sun, soft limb darkening, a thin rim of scatter.
    float lam = max(dot(n, normalize(uSun)), 0.0);
    vec3 view = normalize(cameraPosition - vW);
    float limb = pow(max(dot(n, view), 0.0), 0.55);
    vec3 lit = col * (0.12 + lam * 1.15) * limb;
    lit += col * pow(1.0 - max(dot(n, view), 0.0), 3.0) * 0.25;

    gl_FragColor = vec4(lit, 1.0);
  }
`

const GIANT_VERT = /* glsl */ `
  varying vec3 vN;
  varying vec3 vW;
  void main() {
    vec4 w = modelMatrix * vec4(position, 1.0);
    vW = w.xyz;
    vN = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`

function GasGiant({
  position,
  radius,
  seed = 0,
}: {
  position: [number, number, number]
  radius: number
  seed?: number
}) {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: GIANT_VERT,
        fragmentShader: GIANT_FRAG,
        uniforms: {
          uTime: { value: 0 },
          uSun: { value: new THREE.Vector3(0.6, 0.35, 0.5) },
          uSeed: { value: seed },
        },
      }),
    [seed],
  )
  useEffect(() => () => mat.dispose(), [mat])
  const ref = useRef<THREE.Mesh>(null)

  useFrame((state) => {
    mat.uniforms.uTime.value = state.clock.elapsedTime
    if (ref.current) ref.current.rotation.y += 0.0006
  })

  return (
    <mesh ref={ref} position={position} material={mat}>
      <sphereGeometry args={[radius, 96, 64]} />
    </mesh>
  )
}

function Saturn() {
  const { scene } = useGLTF('/models/saturn.glb', '/draco/')
  const fitted = useMemo(() => {
    const f = fit(scene, 230)
    glow(f, 0.5)
    f.traverse((o) => {
      const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined
      if (m) m.fog = false
    })
    return f
  }, [scene])
  const ref = useRef<THREE.Group>(null)
  useFrame((_, delta) => {
    if (ref.current) ref.current.rotation.y += delta * 0.01
  })
  return (
    <group ref={ref} position={[120, 20, -1010]} rotation={[0.35, 0, -0.22]}>
      <primitive object={fitted} />
    </group>
  )
}

function Place({
  url,
  position,
  size,
  spin = 0.05,
  boost = 1.2,
}: {
  url: string
  position: [number, number, number]
  size: number
  spin?: number
  boost?: number
}) {
  const { scene } = useGLTF(url, '/draco/')
  const group = useRef<THREE.Group>(null)
  const fitted = useMemo(() => {
    const f = fit(scene, size)
    glow(f, boost)
    f.traverse((o) => {
      const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined
      if (m) m.fog = false
    })
    return f
  }, [scene, size, boost])

  useFrame((_, delta) => {
    const g = group.current
    if (!g) return
    g.rotation.y += delta * spin
  })

  return (
    <group ref={group} position={position}>
      <primitive object={fitted} />
    </group>
  )
}

/* — camera + the numbers that drive the screen — */

const HOLE = new THREE.Vector3(0, 0, 0)
const _look = new THREE.Vector3()
const _ahead = new THREE.Vector3()
const _rpos = new THREE.Vector3()
const _rtan = new THREE.Vector3()
const _far = new THREE.Vector3()

function Rig() {
  const shake = useMemo(() => new THREE.Vector3(), [])

  useFrame((state) => {
    const f = dive.fall
    const t = state.clock.elapsedTime

    pathAt(f, _p, _t)
    // Handheld drift, stronger while running.
    const hall = band(f, ST.hall)
    shake.set(
      Math.sin(t * 1.7) * 0.25 + Math.sin(t * 9.1) * 0.06 * hall,
      Math.cos(t * 1.3) * 0.2 + Math.sin(t * 8.3) * 0.05 * hall,
      0,
    )
    state.camera.position.copy(_p).add(shake)

    // The rabbit, a beat ahead.
    const lead = 0.03 + band(f, ST.hall) * 0.022
    pathAt(f + lead, _rpos, _rtan)

    // Look: the hole owns the approach; after that, just past the rabbit.
    _ahead.copy(_rpos).addScaledVector(_rtan, 16)
    _look.copy(_ahead)
    const holeW = 1 - THREE.MathUtils.smoothstep(f, 0.22, 0.36)
    _look.lerp(HOLE, holeW * 0.92)
    _look.lerp(_far.copy(_p).addScaledVector(_t, 60), band(f, ST.hall) * 0.7)
    state.camera.lookAt(_look)

    // Roll into the gates.
    state.camera.rotation.z +=
      Math.sin(THREE.MathUtils.smoothstep(f, 0.3, 0.5) * Math.PI) * 0.45 +
      Math.sin(THREE.MathUtils.smoothstep(f, 0.6, 0.68) * Math.PI) * 0.2

    // Lens strength: on for the approach and crossing, off afterwards.
    dive.lens =
      THREE.MathUtils.smoothstep(f, 0.06, 0.16) * (1 - THREE.MathUtils.smoothstep(f, 0.4, 0.46))

    // Screen-space gravity.
    const pinch =
      -0.8 *
      THREE.MathUtils.smoothstep(f, 0.26, 0.4) *
      (1 - THREE.MathUtils.smoothstep(f, 0.44, 0.52))
    const gates =
      0.5 *
      (Math.exp(-Math.pow((f - 0.38) * 26, 2)) +
        Math.exp(-Math.pow((f - 0.625) * 26, 2)) +
        Math.exp(-Math.pow((f - 0.785) * 26, 2)) +
        Math.exp(-Math.pow((f - 0.92) * 26, 2)))
    const stretch =
      0.7 * THREE.MathUtils.smoothstep(f, 0.42, 0.5) * (1 - THREE.MathUtils.smoothstep(f, 0.56, 0.62))
    dive.warp = pinch + gates + stretch
    dive.aber =
      0.12 +
      0.9 * THREE.MathUtils.smoothstep(f, 0.16, 0.42) * (1 - THREE.MathUtils.smoothstep(f, 0.94, 1))
    dive.flash =
      Math.exp(-Math.pow((f - 0.395) * 30, 2)) * 0.95 +
      Math.exp(-Math.pow((f - 0.625) * 30, 2)) * 0.7 +
      Math.exp(-Math.pow((f - 0.785) * 30, 2)) * 0.7 +
      Math.exp(-Math.pow((f - 0.92) * 30, 2)) * 0.7 +
      THREE.MathUtils.smoothstep(f, 0.975, 1) * 0.9
  })

  return null
}

/* — the section — */

export default function Space() {
  const root = useRef<HTMLElement>(null)
  const copy = useRef<HTMLDivElement>(null)
  const end = useRef<HTMLDivElement>(null)
  const [live, setLive] = useState(false)
  const [stage, setStage] = useState(0)
  const preloaded = useRef(false)
  const reduced = prefersReducedMotion()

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
          const a = self.start + vh * 0.5
          const b = self.end - vh * 0.5
          dive.fall = THREE.MathUtils.clamp((self.scroll() - a) / (b - a), 0, 1)
          const f = dive.fall
          const s =
            f < ST.gate1[0] ? 0 : f < ST.gate2[0] ? 1 : f < ST.gate3[0] ? 2 : f < ST.gate4[0] ? 3 : 4
          setStage((prev) => (prev === s ? prev : s))
        },
        onToggle: (self) => {
          setLive(self.isActive)
          if (self.isActive && !preloaded.current) {
            preloaded.current = true
            useGLTF.preload('/models/bloody_bunny.glb', '/draco/')
            useGLTF.preload('/models/moon.glb', '/draco/')
            if (quality.heavy) useGLTF.preload('/models/saturn.glb', '/draco/')
          }
        },
      })
      setLive(st.isActive)
      return () => st.kill()
    }, el)
    return () => ctx.revert()
  }, [])

  useEffect(() => {
    let raf = 0
    const tick = () => {
      if (copy.current) {
        const o = 1 - THREE.MathUtils.smoothstep(dive.fall, 0.05, 0.16)
        copy.current.style.opacity = String(o)
        copy.current.style.transform = `translateY(${-dive.fall * 120}px)`
      }
      if (end.current) {
        end.current.style.opacity = String(THREE.MathUtils.smoothstep(dive.fall, 0.955, 0.995))
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [])

  return (
    <section ref={root} id="space" className="relative h-[940svh]">
      <div className="sticky top-0 h-[100svh] overflow-hidden bg-[#050507]">
        <div className="absolute inset-0">
          {live && (
            <Canvas
              camera={{ position: [0, 14, 250], fov: 55, near: 0.1, far: 2400 }}
              gl={{ antialias: true, alpha: false, powerPreference: 'high-performance' }}
              dpr={quality.dpr}
            >
              <color attach="background" args={['#050507']} />
              <fog attach="fog" args={['#050507', 60, 420]} />
              <ambientLight intensity={0.3} />
              <directionalLight position={[6, 10, 8]} intensity={0.7} color="#f0f1fa" />
              <directionalLight position={[-8, -4, -6]} intensity={0.5} color="#c2c3cf" />
              {quality.post && <Effects />}
              <PerfWatch />
              <Rig />
              <Starfield count={quality.stars} />
              {!quality.post && <HoleFallback />}

              <Suspense fallback={null}>
                <Bunny />
              </Suspense>

              {stage === 1 && <Hallway />}

              {stage === 2 && (
                <Suspense fallback={null}>
                  <Moon />
                </Suspense>
              )}

              {stage === 3 && <GasGiant position={[-320, 40, -760]} radius={150} seed={0.4} />}

              {stage === 4 &&
                (quality.heavy ? (
                  <Suspense fallback={null}>
                    <Saturn />
                  </Suspense>
                ) : (
                  <GasGiant position={[120, 20, -1010]} radius={110} seed={2.1} />
                ))}

              {/* A last companion place, drifting past the moon stage. */}
              {stage === 2 && quality.heavy && (
                <Suspense fallback={null}>
                  <Place url="/models/onigiri.glb" position={[-26, 10, -560]} size={16} spin={0.2} boost={1.1} />
                </Suspense>
              )}
            </Canvas>
          )}
        </div>

        <div
          ref={copy}
          className="pointer-events-none relative z-10 flex h-full flex-col justify-end px-5 pb-[16svh] sm:px-8"
        >
          <span className="u-label text-white/45">04 · the dive</span>
          <RevealLines
            className="mt-4 u-display text-[clamp(2.4rem,6vw,5.2rem)] leading-[0.95] text-white"
            stagger={0.1}
          >
            follow the rabbit.
          </RevealLines>
        </div>

        <div
          ref={end}
          className="pointer-events-none absolute inset-x-0 bottom-[14svh] z-10 flex justify-center opacity-0"
        >
          <p className="u-display text-[clamp(1.1rem,2.4vw,1.8rem)] text-white/70">
            see you on the other side.
          </p>
        </div>

        {reduced && (
          <div className="absolute inset-0 z-20 flex items-center justify-center bg-[#050507]/80">
            <p className="u-display text-white/70">motion reduced — the dive is paused.</p>
          </div>
        )}
      </div>
    </section>
  )
}
