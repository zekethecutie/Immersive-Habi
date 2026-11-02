# VISION & TASTE

> Why Habi looks the way it does, what it is allowed to steal, and what gets it rejected.
> Companion: `docs/taste/` (15 generated taste images) and `06-STYLE-REVISION.md` (the revision spec).

## 1. The mission

Habi is the public face of a one-product studio-network. The founder's goal is revenue first, reputation second: **one fixed-scope wedge** ("the weave sprint", 10 working days) sold honestly, with everything else growing out of it. The site must therefore do two jobs at once:

1. **Prove craft at awwwards site-of-the-day level** — because the work *is* the sales pitch for a studio with no client history yet.
2. **Convert quietly** — one clear offer, one clear next step ("book a sprint"), no price tag, no fake scarcity, no fabricated clients.

The founder's taste bar, in their words: "award-winning level, ORYZO / Lusion / Ubernatural", "detailed, deliberate and with intention, high fidelity", "you MUST analyze the references carefully, they are the TASTE and VIBE of our portfolio, this is design".

## 2. The references (and what we take from each)

We take **techniques, layouts and ideas** — never files, assets, copy or marks. Credit is given openly in-product ("inspired by lusion.co") and in `05-RESEARCH.md`.

| Reference | What we take |
| --- | --- |
| **lusion.co** | The preloader as a brand moment (digit odometer); the crosshair/mono-label instrument language; vh-multiple scroll rhythm; the 4200vh tunnel fly-through idea (our dive); horizontal-pan about; 3D-flip capability cards; filmstrip project overlay; cursor-scrubbed footer; interstitial NEXT strips. See `05-RESEARCH.md` §5. |
| **ubernatural.io** | Shared spring-physics entry token (`--spring: 0.81s` + baked `linear()` curve, `05-RESEARCH.md` §6); video-poster work rows; the drag-track "carousel" of works (served HTML suggests a 2D drag track with spring easing rather than a true 3D cylinder — our wardrobe may be a real cylinder but must *feel* like this); class-driven theme flips; near-black + off-white discipline. |
| **KITSUNE landing** (founder-sent screenshot) | 3D object *behind* display type, type overlapping the render, depth via occlusion not shadows. |
| **animos spiral-stream editor** (founder-sent) | A single continuous flowing spine carrying content; scroll as a camera on a rail. |
| **The habi brand board** (founder-sent) | The interlocked-knot mark, lowercase "habi" wordmark, tagline "WEAVING IDEAS, BUILDING IMMERSIVE DIGITAL & CREATIVE SOLUTIONS.", black lanyard/badge mocks. This is the identity source of truth. |
| **Lanyard strap / badge mocks** (founder-sent: CXI, alpha, Vertical) | The *physical object* language: punched slots, woven straps, ID-card frames, hang angles. Becomes the component grammar in the revision (`06-STYLE-REVISION.md` §2). |
| **Sketchfab black-hole screenshot** (founder-sent) | The target look for the dive: glowing ringed accretion disk, visible spin, volumetric bloom. Drives task #58. |

## 3. Identity in one paragraph

Habi weaves. The mark is two interlocked square links with an over-under weave (the "lanyard knot", `src/lib/mark.ts` — one source of truth for logo, favicon and the intro's morph target). The voice is lowercase and gentle; the only shouting is size. The palette is monochrome with weight: near-black and off-white, one hairline accent at a time. Everything behaves like a physical object — badges hang, threads pull, pixels assemble, type has mass — because "weaving" is only believable if the site feels made by hands.

## 4. Design laws (the checklist a section must pass)

Distilled from `05-RESEARCH.md` and the founder's rejections. A section is "habi" when:

1. **Near-black canvas, off-white type.** `#0a0a0c` ground, `#f0f1fa` ink. One restrained accent per *moment*, never per page; never as a gradient fill.
2. **Type carries the hierarchy.** Display lowercase, tight tracking (≈ −0.02em), line-height ≈ 0.95, sizes 6–17vw for hero moments. Tiny uppercase letterspaced mono (IBM Plex Mono) for indices, kickers, telemetry. Body in dim grey at a comfortable measure. Headlines 2–6 words.
3. **Physical objects, not cards.** Prefer badge/lanyard frames, plinths, hanging straps, punched slots, hairline rules and soft-solid curves (24–36px radii) over generic rounded cards with drop shadows. Shadows are ambient and soft or absent.
4. **Asymmetry and negative space.** Editorial grids, one dominant element, generous emptiness. Three-equal-cards is an automatic fail.
5. **Scroll is the camera.** Sequences run in vh multiples; big scrubs are linear; entries share **one** spring token — ubernatural's, verbatim: `--spring: 0.81s` with `linear(0 0%, … 1.015 60% … 1 100%)` (~1.5% overshoot peaking at 60%). One physics for every entry reads as "designed". Nothing animates "because it can".
6. **Consistency beats hero moments.** Every section must feel like the same world; budget effort for the transitions *between* sections. Design by subtraction: fewer typefaces, fewer colours, fewer UI ideas competing.
7. **Restraint in the intro.** No grid background, no purple/blue/orange, no logo spin. The intro is: pixels assemble → crisp wordmark → hold → knot draws on → lift.
8. **Honesty is a design material.** Credits visible, self-initiated work labelled as such, no price numbers, no fake scarcity chips.
9. **Performance is part of the taste.** Quality tiers (`lib/quality.ts`) degrade gracefully; the intro never traps a visitor (it resolves on error too).

## 5. Rejection history (what "AI-generated" meant, each time)

- v1: pastel gradients, three equal feature cards, uppercase editorial shouting → "systemic".
- v2: beige/vintage direction, scribble decorations, explanatory paragraphs under every heading → "ai generated".
- v3 (current freeze): clean but *light-mode generic* — near-white base with soft grey cards reads like a SaaS template; sections explain themselves; the dive's disk doesn't spin; models lost their textures in re-export.
The pattern: **generic symmetry, gradient fills, explanatory copy, and anything that looks assembled rather than made.** The revision in `06-STYLE-REVISION.md` attacks exactly these.

## 6. Voice & copy rules

- Lowercase everywhere except mono micro-labels.
- Sentences sound like a person: "the number comes from a conversation, not a price tag."
- Never state a price. Never claim clients, awards or revenue we don't have.
- Section kickers are mono indices: `01 — studio`, `02 — selected work`, …
- Credits are first-class copy, not a legal footnote.
