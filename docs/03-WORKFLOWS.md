# WORKFLOWS

> The rituals that keep Habi verifiable. Follow them after **every** section change.
> All paths relative to `studio/` unless absolute.

## 1. Dev server

```bash
cd studio
nohup npx vite --port 5199 --strictPort > vite.log 2>&1 &
```

- Port is **5199** (probes default to it). Bind takes ~11s; a first `curl -s -o /dev/null -w "%{http_code}" http://localhost:5199/` returning `000` is normal — wait and retry once.
- Check `vite.log` if it never binds. Kill with `pkill -f "vite --port 5199"` only after confirming you started it.

## 2. Typecheck & lint (before any probe)

```bash
cd studio && npx tsc -b      # strict; noUnusedLocals — remove unused imports
cd studio && npm run lint    # oxlint
```

## 3. Headless verification loop

Probes live in `scripts/`, take **URL as argv[2]** and **tier as argv[3]** (`lite|balanced|cinematic`, default cinematic), and write PNGs to `shots/`.

| Probe | Captures |
| --- | --- |
| `node scripts/debug-intro.mjs [url] [tier]` | Intro beats at 500…13200ms + `phase` from `window.__habiPhase`, counter value, block count, lift state. |
| `node scripts/debug-dive.mjs [url] [tier]` | Dive stages via `window.__habiDive` (`fall/warp/aber/flash/lens`). |
| `node scripts/debug-stair.mjs [url] [tier]` | Staircase carousel states. |
| `node scripts/debug-wardrobe.mjs [url] [tier]` | Wardrobe room states. |
| `node scripts/debug-hit.mjs [url]` | Click-target hit testing. |
| `node scripts/verify.mjs [url]` | Whole-page pass: sections present, console errors, screenshots. |
| `node scripts/transition.mjs`, `interact.mjs`, `shot-slot.mjs` | Curtain transitions, cursor/interaction states, single slot shots. |

Ritual: typecheck → probe the touched section → **read the PNGs** (the Read tool renders images) → fix → re-probe. Never claim a section works from code alone.

### Headless caveats (learned the hard way)
- SwiftShader renders <1fps and **serializes GL shader compiles across WebGL contexts**. A second live canvas during the intro starves the main thread; that is why `IntroGrid` mounts only from the build phase. Cinematic-tier probes may finish sequences late but in order; use `lite` to verify logic fast.
- Five canvases exist (Loader, Scene, Space, Wardrobe, Work). Don't add a sixth ungated.
- Console errors are collected by the probes and printed at the end — treat any `pageerror` as a failure.

## 4. GLB pipeline (task #59) — textures stay original

Originals (Sketchfab downloads, with `license.txt`): `raw/<name>/scene.gltf + scene.bin + textures/` for `backrooms_vr, black_hole, dimensional_spirals, errie_dimension_baked, grid_lock, moon, onigiri, saturn`. (`sneakers`, `groove_bags`, `bloody_bunny` arrived as ready `.glb` and have no `raw/` dir.)
Outputs: `public/models/*.glb`. Draco decoder lives in `public/draco/`.

**The rule:** compress **geometry only** (draco). The earlier pass also downscaled textures and converted them to webp — that is exactly what made the models look flat and grey. Never repeat it.

```bash
cd studio
# geometry-only optimize; keep every texture at original resolution/encoding
npx @gltf-transform/cli optimize raw/grid_lock/scene.gltf public/models/gridlock.glb \
  --compress draco --texture-compress none
```

(If a flag name differs in the installed CLI version, run `npx @gltf-transform/cli optimize --help` and choose the equivalent: draco for geometry, **no** texture compression/resizing.) After re-export: check file size dropped mostly via geometry, open the affected section headless, and confirm textures read as the artist's originals. Keep `raw/*/license.txt` untouched — `src/lib/credits.ts` strings must match them verbatim.

Size watchlist: `groove_bags.glb` 17MB, `saturn.glb` 18MB, `onigiri.glb` 7.6MB — these are why `quality.heavy` gates them and why the intro preloads them in stages.

## 5. Adding a section (the ritual)

1. Read `06-STYLE-REVISION.md` §4 for its intent + taste image.
2. One verb, one dominant element, mono kicker with the canonical index (§4 numbering table).
3. Build in monochrome first; accent last and once.
4. Stage-gate any canvas/3D mount on viewport ownership.
5. Typecheck → probe → read PNGs → fix.
6. Update `04-SECTION-STATUS.md` when done.

## 6. Deploy (founder is a minor — free tiers only)

Netlify / Vercel / Cloudflare Pages free tier. `npm run build` runs `tsc -b && vite build`. Total model payload is ~56MB; keep heavy models behind `quality.heavy` and consider CDN-friendly caching headers, never paid infra. Do not wire payments, analytics-with-cookies, or any paid service without the founder + guardian.

## 7. Documentation hygiene

- Any new hard rule → `00-HANDOFF.md` §2.
- Any new taste law or rejection reason → `01-VISION-AND-TASTE.md` §4/§5.
- Any new landmark worth remembering → `02-ARCHITECTURE.md`.
- Finished/started work → `04-SECTION-STATUS.md` + the task list.
