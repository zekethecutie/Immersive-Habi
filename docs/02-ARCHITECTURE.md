# ARCHITECTURE

> Stack, file map, and the systems that make Habi behave like one object.
> Versions as frozen 2026-10-29 (`studio/package.json`).

## 1. Stack

- **Vite 8.3** + **React 19** + **TypeScript ~6.0** strict (`noUnusedLocals` — unused imports fail the build).
- **Tailwind v4 CSS-first**: design tokens are CSS variables in `src/index.css` under `@theme`. Renaming a token value recolours the whole site in one place — this is how the monochrome pass was done.
- **react-three-fiber v9** + **drei v10** (`useGLTF` comes from **drei**, not fiber) + **three 0.186**.
- **@react-three/postprocessing v3 / postprocessing v6** for the dive's composer chain.
- **GSAP + ScrollTrigger** for scroll choreography; **Lenis** for smooth scroll (`lib/useLenis.ts`).
- **playwright-core** + system Chrome for the headless probe suite (`scripts/`).
- Lint: **oxlint**. Typecheck: `npx tsc -b`.

## 2. Canvas topology (important)

Five `<Canvas>` mounts exist. Each is mounted only while its section owns the viewport (except Scene):

| Canvas | File:line | Role |
| --- | --- | --- |
| Global world | `Scene.tsx:860` | One continuous world behind the whole DOM: knot, soft bodies, ribbon, water. Camera keyframes per section (`Scene.tsx:41` table). Never unmounts. |
| Intro grid | `Loader.tsx:386` | The gridlock model spinning during the pixel build. Mounted only from the build phase onward (headless GL starvation fix). |
| The dive | `Space.tsx:1136` | Black-hole fall: lens shader, warp shader, bloom, staged environments. |
| Wardrobe room | `Wardrobe.tsx:377` | Merch carousel canvas. |
| Staircase | `Work.tsx:845` | Spiral-staircase showcase canvas. |

**Rule:** never add a sixth live canvas without stage-gating it. Headless SwiftShader serializes shader compiles across contexts and starves timers; real GPUs don't care, but the probes are our eyes.

## 3. File map

### `src/lib/`
- `mark.ts` — the lanyard knot, single source of truth: `KNOT_VIEWBOX/KNOT_STROKE/KNOT_PATHS` (third path is the collinear over-under patch), `rasterizeMark(scale)` canvas Path2D rasterizer for the pixel stage.
- `preload.ts` — `ASSETS` manifest (bytes + stage label per model), `prepareAll(onTick)`: 3-way concurrent queue, per-item fraction from XHR progress, `p = (fontsReady?0.12:0) + 0.88*loaded/bytes`, then 'compiling shaders' + 4 frames + 'ready'. Resolves on error too.
- `sfx.ts` — procedural WebAudio ASMR: `armAudio()` on first gesture; `tickAt/sweepAt/thudAt/weaveAt/airAt` scheduled on the same delays as motion; silent unless armed.
- `quality.ts` — tiers `lite|balanced|cinematic` (dpr, post, stars, heavy), persisted in `localStorage['habi-quality']`, session-only `autoDowngrade()` on poor fps.
- `credits.ts` — verbatim Sketchfab CC-BY strings. **Must be surfaced in UI (open task #46).**
- `scrollStore.ts` / `warp.ts` / `curtain.ts` — shared scroll progress store, velocity-warp uniforms, woven page-transition curtain.
- `anim.ts`, `useLenis.ts` — easing helpers, Lenis wiring.

### `src/components/` (DOM order = `App.tsx`)
Chrome: `Ambient` (fixed backdrop layers) · `Scene` (global canvas) · `FlowLines` (procedural scroll lines) · `Cursor` (ring cursor + labels) · `ThreadRail` (scroll progress rail) · `Nav` · `ThreadCurtain` (woven transitions).
Sections: `Hero` → `Work` (index + staircase + case modal) → `Labs` → `Space` (the dive) → `Services` (the weave sprint) → `Wardrobe` → `Process` (pinned morph narrative) → `Collective` → `Contact` → `Footer`.
Shared: `Loader` (intro v3), `Logo` (`KnotMark`), `Reveal` (line-mask reveal + `Magnetic`), `SectionHead`, `Marquee`.

## 4. Intro v3 (`Loader.tsx`) — timings & phases

Phases: `choose → idle → build → resolve → hold → morph → exit`.
Constants: `BUILD_SWEEP 2600`, `BUILD_BLOCK 640`, `BUILD_TOTAL = SWEEP+BLOCK+240`, `RESOLVE_MS 950`, `HOLD_MS 3000`, `DRAW_MS 1150`, `MORPH_TOTAL = DRAW+320`, `BLOOM_MS 700`, `LIFT_MS 950`, `MAX_WAIT 60000`, `GATE 10`.
Behaviour: counter shows **measured** preparation; the pixel build only starts at counter ≥ `GATE`; blocks = sampled wordmark pixels + rasterized knot paired nearest-unclaimed; build → crisp anti-aliased wordmark crossfade (blur 14px→0) → 3s hold → knot SVG draw-on (`pathLength=1`, staggered 150ms) → bloom → root lifts `-101%`. ASMR ticks scheduled on the same delays. Dev hook: `window.__habiPhase`.
Starve-proof rule: **no rAF-driven animation inside Loader** — everything is CSS transitions on transform/opacity/filter with per-block delays.

## 5. The dive (`Space.tsx`) — landmarks

- Stage map `ST` at :47; flight path keyframes + `curveT` at :63–101 (19-keyframe CatmullRom, piecewise).
- `LensShader` ray-marched geodesic lensing; `diskColor(r, ang)` at :151 with `uTime` wave terms :158–159 (spin work pending, task #58).
- Composer: RenderPass → Lens → UnrealBloom (:308) → Warp; per-frame bloom control in `Effects()` :324–335.
- `WarpShader` uniforms ~:245 (pinch/swirl/chromatic/vignette/flash/grain); `dive.warp = pinch + gates + stretch` at :1054; `function Rig()` at :1003 exposes `window.__habiDive = {fall, warp, aber, flash, lens}`.
- Procedural rabbit rig :538–599 (head pivot + spaghettification); hallway :738; moon :806; gas giants :897; saturn :934; `Place` GLB wrapper :956.
- Stage mounts :1156–1180 (onigiri at :1176–1180 to delete; spirals/errie/backrooms to re-add — see `00-HANDOFF.md` Q2).

## 6. Token system (`src/index.css @theme`)

Current (frozen) values: `--color-bg #fbfbfa`, `--color-bg-soft #f3f3f6`, `--color-surface #ffffff`; ink `#0e0e13 / #565661 / #9a9aa6`; `--color-line rgba(14,14,19,0.08)`; accents remapped to monochrome (`--color-iris #101014`, `--color-iris-soft #96969e`, coral likewise, mint/lilac `#96969e`) plus `--color-thread #74747c`. Fonts: General Sans (display/body; stand-in for licensed Aeonik) + IBM Plex Mono. Fluid scale: `--text-hero clamp(2.75rem,6.6vw,6.5rem)` … `--text-label clamp(0.7rem,0.78vw,0.78rem)`.
**The revision flips this to a near-black base** — one edit in `@theme` plus per-section surface classes; see `06-STYLE-REVISION.md` §3.

## 7. Honesty & content systems

- All showcase work is self-initiated; `Work.tsx` copy states it plainly ("no HDRIs, no purchased models, no stock footage").
- `credits.ts` holds verbatim CC-BY attributions; surfacing them in the UI is task #46.
- No price numbers anywhere (`Services.tsx` says "scoped and quoted after a consultation.").
- Labs/Work are meant to become content-driven from a tiny admin editor (tasks #34/#53) — not started.
