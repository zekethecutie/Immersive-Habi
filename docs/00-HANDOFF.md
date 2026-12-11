# HABI — HANDOFF (read this first)

> If you are an agent picking this up: **scan this folder, then work where the queue left off.**
> Read order: `00-HANDOFF.md` → `01-VISION-AND-TASTE.md` → `06-STYLE-REVISION.md` → `02-ARCHITECTURE.md` → `03-WORKFLOWS.md` → `04-SECTION-STATUS.md` → `05-RESEARCH.md`.
> Taste images live in `studio/docs/taste/` (see the manifest in `06-STYLE-REVISION.md`).
> Last updated: **2026-10-29**. Code was **frozen** on this date by the founder for a full style/design revision — do not edit `studio/src/**` until the revision direction in `06-STYLE-REVISION.md` is approved.

---

## 1. What this is

**Habi** is the portfolio site of a tiny studio-network ("habi — one studio for design, development, marketing & graphic design"), built to compete with lusion.co / ubernatural.io / ORYZO at awwwards site-of-the-day level, using **only free resources**. It is a single-page immersive WebGL experience: one continuous 3D world behind the DOM, a scroll-driven fall through a black hole, a pixel-built brand intro, and a lanyard/badge physical-object identity.

Founder context (drives every decision): 16 years old, Philippines, zero revenue so far, wants revenue and a professional studio. Strategy is **one productized wedge** ("the weave sprint", 10 working days) — not ten services. See `01-VISION-AND-TASTE.md` §1.

## 2. Hard rules — never break these

1. **Never use Lusion's actual files** (models, videos, copy, marks). Ideas, techniques and layouts may be taken closely and must be credited openly in-product: "MENTION INSPIRED BY LUSION.CO" (footer credits). Same for ubernatural.io.
2. **No fabricated client work.** Every showcase item is an honest self-initiated piece or study. Copy must never imply paid clients that don't exist.
3. **No price numbers anywhere.** The price is negotiable and reviewed after consultation. Correct copy: "scoped and quoted after a consultation." (already in `Services.tsx`).
4. **Credit every Sketchfab model verbatim.** CC-BY strings live in `studio/src/lib/credits.ts` and are surfaced in the footer's credits disclosure. The file lists only models the site actually loads; downloaded-but-unused ones sit in `UNUSED` there with their source links. Three models are still owed paperwork (`CREDITS_PENDING`): ask the founder for their Sketchfab source pages.
5. **The founder is a minor.** Payment accounts are guardian-owned; deployment must stay on free tiers (Netlify / Vercel / Cloudflare Pages). Never wire paid infra.
6. **Lowercase, gentle voice.** Display type is lowercase; no uppercase editorial shouting except tiny letterspaced mono labels. No vintage beige, no purple-blue gradients, no orange in the intro.
7. **Never abandon Habi.** This project is the flagship; revisions restyle it, they don't replace it.
8. **Models keep their original Sketchfab textures.** The earlier downscale-to-webp pass is what made them look bad; re-export must touch geometry (draco) only — see `03-WORKFLOWS.md` §4 and task #59.

## 3. State snapshot (2026-12-11)

- **Working:** everything in the 2026-10-29 snapshot, plus R0 (monochrome token flip, three-family type system, neutral ambient) and R1 (copy humanized end to end, fake contact and fake prices removed, contact details driven by `src/lib/contact.ts`, footer renders the model licences).
- **Typecheck:** clean (`npx tsc -b` in `studio/`). Production build clean (`npx vite build`).
- **Unfrozen:** the style revision is in flight. R0 and R1 are committed; R2–R5 section restyles remain, per `06-STYLE-REVISION.md` §6.
- **Known-bad / to rework:** staircase carousel (#52), labs (#44/#53), collective + footer 3D ground (#45/#55), mobile (#42), text-animation polish (#41), dive v3 polish (#58), GLB texture fidelity (#59). The unused GLBs listed in `credits.ts` `UNUSED` still ship in `public/models/` and can be deleted.

## 4. The interrupted-work queue (exact landmarks)

Work in this order unless the founder redirects. Line numbers are from the 2026-10-29 freeze.

### Q1 — Style revision — see `06-STYLE-REVISION.md`
Approved and in flight. R0 (tokens, type, ambient) and R1 (copy voice, honest fallbacks, footer credits) are committed. Continue with R2–R5 in `06-STYLE-REVISION.md` §6.

### Q2 — Dive v3 (task #58) — `studio/src/components/Space.tsx`
Goal: the black hole must read like the Sketchfab reference the founder sent (glowing ringed accretion disk, visible spin), and gates must punch with a bouncy magnify/stretch.
- `diskColor(r, ang)` at **line 151**; its `uTime` wave terms at **158–159**. Add *differential* rotation: `ang += uTime * spin(r)` (inner radii faster) so the disk visibly shears/spins instead of shimmering.
- Bloom: `new UnrealBloomPass(new THREE.Vector2(512, 512), 0.85, 0.55, 0.62)` at **line 308**; per-frame control in `Effects()` **324–335** (`rig.bloom.strength = 0.55 + dive.lens*0.5 + dive.flash*0.8`). Raise base glow near the hole and let the disk emission feed it.
- Bouncy gate warp: `dive.warp = pinch + gates + stretch` at **line 1054**; `function Rig()` at **1003**. Add a `uPunch` uniform to WarpShader (uniform block ~line 245): a damped oscillation `punch = A * exp(-k t) * cos(w t)` triggered by each gate gaussian, driving a slight magnify + vertical stretch so gates feel bouncy, not linear.
- Delete the onigiri companion at **1176–1180** (`<Place url="/models/onigiri.glb" position={[-26, 10, -560]} size={16} …/>`) — it doesn't belong in the dive.
- Re-add the three gate fly-throughs so the preloaded assets earn their bytes: spirals ≈ `[0,0,-70] size 60`, errie ≈ `[0,0,-470] size 70`, backrooms ≈ `[0,0,-560] size 80`, each as a `<Place …>` gated on its stage (mount map at **1156–1178**).

### Q3 — GLB texture-faithful re-export (task #59)
Originals: `studio/raw/<name>/scene.gltf + scene.bin + textures + license.txt` (backrooms_vr, black_hole, dimensional_spirals, errie_dimension_baked, grid_lock, moon, onigiri, saturn). Outputs: `studio/public/models/*.glb`. Re-export with `npx @gltf-transform/cli optimize` using **draco geometry only** — do NOT downscale or webp the textures again. Full recipe in `03-WORKFLOWS.md` §4.

### Q4 — Verify the frozen hero/pricing edits (task #60, code done)
`Hero.tsx` (sprint-slots chip removed, all-in-one role line, monochrome CTA) and `Services.tsx` (price number replaced with "scoped and quoted after a consultation.") are typechecked but not visually verified. Run `scripts/verify.mjs` and eyeball `shots/`.

### Q5 — Section rebuilds (tasks #44/#53 labs, #45/#55 collective+footer, #52 staircase, #42 mobile, #41 text animation)
Each has a taste target image in `docs/taste/` and an intent paragraph in `06-STYLE-REVISION.md` §4. Do them one at a time, verify headless after each (`03-WORKFLOWS.md` §3).

### Q6 — Content & honesty layer (tasks #34 admin/CMS, #35 per-section audio + credits)
Model credit surfacing is done: the footer renders every notice from `src/lib/credits.ts`. Still open: Labs and Work become content-driven from a tiny admin editor, and any audio source must be visible in the UI. Ask the founder for the pending Sketchfab source links before writing the remaining credit copy.

## 5. How to work here (short version)

- Dev server: `cd studio && nohup npx vite --port 5199 --strictPort &` — binds in ~11s; first `curl` returning `000` is normal, wait.
- Typecheck: `cd studio && npx tsc -b`. Lint: `npm run lint`.
- Verify visually **headless** with the probes in `studio/scripts/` (they take URL + tier as argv): e.g. `node scripts/debug-intro.mjs http://localhost:5199 lite`. Screenshots land in `studio/shots/`.
- **Headless caveats:** SwiftShader is <1fps and serializes GL shader compiles across WebGL contexts. Five `<Canvas>` mounts exist (Loader, Scene, Space, Wardrobe, Work). Never add a sixth without gating it; a second live canvas during the intro starves timers headless (this bit us once — the fix was mounting `IntroGrid` only from the build phase). Real GPUs are unaffected.
- Full workflows, probe table, GLB pipeline: `03-WORKFLOWS.md`.

## 6. Where things are (one-line map)

`src/App.tsx` shell & section order · `src/components/Loader.tsx` intro v3 · `Scene.tsx` global WebGL world · `Space.tsx` the dive · `Work.tsx` showcase + staircase · `Wardrobe.tsx` merch room · `Hero/Services/Process/Collective/Contact/Labs/Footer/Nav/Cursor/ThreadRail/ThreadCurtain/FlowLines/Ambient` DOM sections & chrome · `src/lib/` mark, preload, sfx, quality, credits, scrollStore, warp, curtain, anim, useLenis · `scripts/` headless probes · `raw/` original Sketchfab downloads · `public/models/` optimized glb · `docs/` this folder.

## 7. If you get stuck

- Something looks "AI-generated / systemic" to the founder → the failure is generic symmetry, gradient fills, three-equal-cards, or explanatory copy. Fix by making it physical, asymmetric, quieter, or weirder. See `01-VISION-AND-TASTE.md` §4 (design laws) and §5 (rejection history).
- Intro hangs headless → check `window.__habiPhase` (dev-only hook) via `debug-intro.mjs`; it is almost always GL starvation, not logic.
- A model looks flat/grey → it was re-exported with webp textures; redo from `raw/` per Q3.
