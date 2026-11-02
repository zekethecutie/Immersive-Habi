# STYLE REVISION v3 — "THE INSTRUMENT ROOM"

> **Status: PLANNED, NOT STARTED. Code frozen 2026-10-29 by the founder until this direction is approved.**
> Taste images: `docs/taste/00…14`. Research basis: `05-RESEARCH.md`. Laws: `01-VISION-AND-TASTE.md` §4.
> This document is the single source of truth for *how the site should look*; `04-SECTION-STATUS.md` says *what state each section is in*.

## 1. Diagnosis — why the frozen version reads "AI-generated"

1. **Light-mode SaaS base.** Near-white `#fbfbfa` with soft grey rounded cards is the default look of every template; nothing in it is *made*.
2. **Cards instead of objects.** Sections wrap content in equal rounded rectangles with gradients — the exact pattern the founder rejected twice.
3. **Type carries no mass.** Display sizes are polite (2–3rem); hierarchy comes from colour chips instead of scale.
4. **Sections explain themselves.** Kickers + intros + paragraphs say what the eye should already feel.
5. **The dark moments are islands.** Labs/dive/wardrobe are dark while everything else is light, so the page has no single world.
6. **Models lost their skins.** Webp/downscale re-export flattened the Sketchfab textures (task #59), making 3D look like grey clay.

## 2. The direction — physical grammar

Name: **the instrument room**. One continuous near-black room; every UI element behaves like a physical object in it.

- **Ground:** near-black `#0a0a0c`; elevated surfaces `#121216`/`#141419`; hairlines `rgba(240,241,250,0.09)`; ink `#f0f1fa`, soft `#a9a9b4`, faint `#6d6d78`. Fine film grain over everything (CSS noise, 2–3% opacity).
- **Objects, not cards:** ID-badge frames with punched lanyard slots and woven straps (services, contact, collective); plinths under objects (wardrobe); specimen drawers (labs); hanging straps; hairline rules everywhere else. Radii 24–36px on objects, 999px on pills. Shadows: ambient, soft, near-invisible — depth comes from light on the object, not drop shadows.
- **Type is the hierarchy:** display lowercase General Sans at 6–17vw for moments, tracking −0.02em, lh 0.95; IBM Plex Mono uppercase 10–12px letterspaced for indices/kickers/telemetry; body 15–17px dim grey at ≤62ch. Headlines 2–6 words.
- **One accent, optional:** `--color-thread` (signal orange `#ff5a2b`) reserved for a single hairline thread in the hero and for active markers. **Default OFF (pure B/W)** until the founder opts in; never in the intro; never as a fill or gradient.
- **Motion laws:** entries share ubernatural's spring token verbatim — `--spring: 0.81s` + `linear(0 0%, 0.02 2.5%, 0.072 5%, 0.144 7.5%, 0.227 10%, 0.316 12.5%, 0.406 15%, 0.492 17.5%, 0.573 20%, 0.647 22.5%, 0.713 25%, 0.77 27.5%, 0.82 30%, 0.863 32.5%, 0.898 35%, 0.927 37.5%, 0.951 40%, 0.969 42.5%, 0.984 45%, 0.995 47.5%, 1.003 50%, 1.008 52.5%, 1.012 55%, 1.014 57.5%, 1.015 60% … 1 100%)` — one physics for every entry; long scrubs linear; spring overshoot only on physical objects (badges settle, plinths don't); section rhythm in vh multiples; interstitial "next"/"continue to scroll" strips between major sequences (lusion's pacing device).

## 3. Token flip (the one-place edit)

In `src/index.css @theme`, replace values (names stay, so components recolour in place):

```
--color-bg: #0a0a0c;      --color-bg-soft: #101014;   --color-surface: #141419;
--color-ink: #f0f1fa;     --color-ink-soft: #a9a9b4;  --color-ink-faint: #6d6d78;
--color-line: rgba(240,241,250,0.09);
--color-iris: #f0f1fa;    --color-iris-soft: #a9a9b4;
--color-coral: #f0f1fa;   --color-coral-soft: #a9a9b4;
--color-mint: #a9a9b4;    --color-lilac: #a9a9b4;
--color-thread: #ff5a2b;  /* opt-in accent, hairlines only */
```

Then audit: any `bg-surface/60`, `text-white/…`, gradient overlays and `hover:bg-ink` idioms that assumed a light base (Services, Hero, Work modal, Nav sheet) get per-section fixes in R2. `html { background-color: var(--color-bg) }` already handles the viewport backdrop.

## 4. Per-section intent (canonical index → taste image → verb)

| # | Section | Image | Verb | Intent |
| --- | --- | --- | --- | --- |
| 00 | intro | `01-intro.png` | assemble | Keep sequence exactly; recolor pixels/wordmark to new ink; keep no-grid/no-colour. |
| 01 | hero | `02-hero.png` | hang | Two-line display at ~13vw left; knot render right, *behind* the second line (occlusion, KITSUNE); mono index bottom-left; optional thread hairline; CTA pill. |
| 02 | work index | `03-work-index.png` | index | Hairline rows: mono index+year / big lowercase title / dark thumb plate; hover inverts the whole band to off-white. |
| 02b | case modal | `04-work-detail.png` | open | Full-bleed render top with title overlapping; sticky mono meta table left (incl. CC-BY credit lines); body + one big lowercase pull quote right. |
| 03 | labs | `05-labs.png` | poke | Specimen-drawer grid; live thumbnails; mono readout strip (`fps / tris / draw`) on the expanded tile; status tags live/wip/archived. |
| 04 | dive | `06-dive.png` | fall | Q2 landmarks in `00-HANDOFF.md`; disk differential spin + glow; bouncy gate punch; flight-log gate labels on left; telemetry top-right. |
| 05 | offer | `07-services.png` | hang | The badge card: punched slot + strap off-frame, included list in two columns, "scoped and quoted after a consultation.", pill CTA; right column three quiet rows. |
| 06 | wardrobe | `08-wardrobe.png` | rotate | Plinths, single key light, long soft shadows; rail markers; drag hint; drag-track feel with the shared spring token (ubernatural's served HTML suggests a 2D drag track, not a true cylinder — a real 3D cylinder is fine but must *feel* like that). |
| 07 | process | `09-process.png` | morph | One giant word morphing via pixel scatter (same language as intro); vertical node timeline left; active-step copy right. |
| 08 | collective | `10-collective.png` | hang | Team as hanging badges, dithered B/W portraits, varied hang heights/rotations; honest copy kept. |
| 09 | contact | `11-contact.png` | fill | Intake-sheet badge: hairline inputs, budget chips, pill submit; left column "start a project." + mono contact lines. |
| — | footer | `12-footer.png` | close | 22vw wordmark cropped at edge; three hairline columns incl. credits + "inspired by lusion.co"; tagline marquee; sound toggle. |
| — | chrome | `13-chrome.png` | guide | Nav shrinks to floating charcoal pill; cursor ring gains mono word on hover; rail marker + %; woven curtain kept. |
| — | mobile | `14-mobile.png` | stack | After desktop lands: 390×844 pass, badges go full-width, rows stack, dive keeps scroll-only. |

Renumber kickers to the canonical column in one pass (current drift noted in `04-SECTION-STATUS.md`).

## 5. What does NOT change

- Intro v3 sequence, timings, gate, ASMR, mark system, favicon.
- Dive architecture (path, stages, lens/warp composer) — only the polish items in Q2.
- Honesty copy, no-price rule, credits data, "self-initiated" statements.
- Quality tiers, preload truthfulness, probe suite, five-canvas topology.
- The lowercase gentle voice.

## 6. Phases (execute in order after approval)

| Phase | Scope | Effort | Risk | Verify |
| --- | --- | --- | --- | --- |
| R0 | Token flip + grain + audit light-base idioms | S | Medium (contrast regressions) | `verify.mjs` + read shots |
| R1 | Chrome: nav pill, cursor word, rail, renumber kickers | S | Low | `transition.mjs`, `interact.mjs` |
| R2 | Hero + work index + case modal | M | Medium | `verify.mjs`, `debug-hit.mjs` |
| R3 | Dive v3 (Q2) + GLB texture re-export (#59) | M | Medium (perf) | `debug-dive.mjs` on lite+cinematic |
| R4 | Offer badge + wardrobe vitrine + process morph | M | Low | `debug-wardrobe.mjs`, shots |
| R5 | Labs bench + collective badges + contact intake + footer | L | Low | `verify.mjs` |
| R6 | Mobile pass + a11y/contrast + credits surfacing (#46) + launch checklist (semantic headings, alt text, unique titles, `llms.txt`, kill CSS blur, test in Instagram/X/Telegram in-app browsers, Lighthouse) | M | Medium | probes at 390×844 |

Each phase ends with: typecheck → probe → **read the PNGs** → update `04-SECTION-STATUS.md`.

## 7. Taste manifest (`docs/taste/`)

| File | Shows | Laws demonstrated |
| --- | --- | --- |
| `00-style-board.png` | tokens, type scale, mark, badge/pill/rail components | 1,2,3 |
| `01-intro.png` | pixel-assembly + odometer counter | 6, honesty |
| `02-hero.png` | type-over-3D occlusion, thread hairline, mono index | 1,2,4 |
| `03-work-index.png` | hairline rows + hover inversion | 2,4,5 |
| `04-work-detail.png` | sticky meta + pull quote + progress rail | 2,7 |
| `05-labs.png` | specimen drawers + live readout | 3,5 |
| `06-dive.png` | glowing spinning disk, rabbit, flight log | 1,5 |
| `07-services.png` | hanging badge card, no price number | 3, honesty |
| `08-wardrobe.png` | plinths + key light + rail | 3,5 |
| `09-process.png` | pixel-scatter word morph + node timeline | 2,6 |
| `10-collective.png` | hanging badges, dithered portraits | 3,4 |
| `11-contact.png` | intake-sheet form, budget chips | 3, honesty |
| `12-footer.png` | 22vw wordmark, credits column, marquee | 2,7 |
| `13-chrome.png` | nav pill, cursor states, rail, woven transition | 5 |
| `14-mobile.png` | three-screen mobile stack | 4 |

(Kicker numbers printed inside a few images follow the old order; the canonical order is §4.)

## 8. Acceptance criteria (the awwwards test)

A section ships when: one verb names it · one element dominates · no equal-card grids · no gradient fills · type scale carries hierarchy · mono labels ≤12px · scroll beat lands on a viewport edge · credits/honesty intact · headless probe PNGs read as intentional · founder says it doesn't look "systemic".

## 9. Open decisions for the founder

1. Accent: pure B/W (recommended) vs opt-in `--color-thread` orange hairline.
2. Contact budget chips: keep range chips ("under 1k / 1-3k / 3-8k / talk first") or remove numbers entirely?
3. Footer marquee: tagline verbatim ("weaving ideas, building immersive digital & creative solutions")?
4. Labs: ship the bench first and wire the admin (#34) later, or block on admin?
