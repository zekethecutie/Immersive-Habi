# RESEARCH — LUSION / UBERNATURAL BEHIND THE SCENES

> Compiled 2026-10-29 by a research agent (98 tool calls, primary sources preferred), merged with an earlier section teardown.
> Confidence: [confirmed] primary source · [reported] credible secondary · [unclear] weak/speculative.
> **We borrow techniques, never files.** Credit in-product: "inspired by lusion.co".
> Correction note: an earlier draft of this doc mis-stated Lusion's home and founders. Verified facts below supersede it.

## 1. Studio profile & philosophy

- **Bristol, UK** (Suite 2, 9 Marsh Street, BS1 4AA). Founded by **Edan Kwan** (co-founder, ECD & lead engineer; Hong Kong-born, music first, then self-taught design/code, NYC agency, then independent) in **September 2017**. Site won **Site of the Year at FWA, Awwwards and CSSDA**; clients include Coca-Cola, Porsche, Max Mara, Google. [confirmed] — tympanus.net/codrops/2026-04-13/lusion-where-digital-craft-meets-ambitious-experimentation/ · vimeo.com/lusionltd · lusion.co
- Philosophy, verbatim: "We like building things from scratch. Not because it sounds nice on a case study, but because the best ideas usually fall apart the moment you force them into a template. So every project gets its own system, its own logic, and its own flavour." [confirmed, Codrops]
- "**The pipeline follows the idea, not the other way around.**" [confirmed — blog.lusion.co, Oryzo BTS Part 2]
- Their claimed differentiator is **customised assets**, not shaders: "There is an area of real-time graphics applications, especially for the web, which is pretty much untouched... which is customised assets... Every single visual on our website uses some custom assets." [confirmed — Awwwards case study, Site of the Month May 2019]
- 2019 stance: they deliberately rejected "a gorgeously minimalist design theme" because it wouldn't give creative/technical freedom; "we build epic, real-time, interactive experiences to blow people's minds." [confirmed, same]
- Team size never published; "a small team of exceptionally trained digital producers". [reported] Oryzo credits read "closer to an orchestra, where each person plays a specific role"; Part 3 credited to Edan Kwan + Andrii Ovsiannikov. [confirmed — blog.lusion.co Part 3]

## 2. lusion.co behind the scenes

- **The richest primary source is blog.lusion.co's 7-part "Oryzo BTS" series — only Parts 1–3 are published** (concept/creative direction; 3D design & motion graphics; website UX/UI & illustrations). Parts 4–7 ("WebGL/ThreeJS Tricks") are still unpublished, so **no official technical breakdown of the current lusion.co WebGL layer exists.** [confirmed]
- **v1 (2019)** took "on-and-off roughly a year" while establishing the studio. Tools: Houdini FX, Photoshop, VS Code, three.js, tweenlite, webpack, less, budo, a custom node.js static generator; "the website is purely static"; video rendered in Redshift3D. [confirmed — Awwwards case study · commarts.com/webpicks/lusion]
- **Concrete v1 budgets** (the most stealable numbers in this report): homepage cloth sim pre-calculated in Houdini in **4 directions**, stored in **one ArrayBuffer**, blended at runtime against user input → **220KB gzipped**. Contact cloth baked as **vertex animation textures**: 3 directions into **2 PNGs** (positions + normals); baseline 1.1s × 60fps × 1,024 verts × 3 axes × 4 bytes = **792KB/direction**; desktop ran **4,096 verts**. Three fixes: **11 keyframes for a 66-frame** animation + runtime interpolation; **16-bit int + divider** instead of float32; PNG for LZW but **no PNG optimisation** "because we need full precision" → **983KB desktop / 246KB mobile** for all 3 directions. [confirmed, same]
- Beethoven bust: pre-rendered normal/AO/thickness + 2 diffuse-illumination sets + 2 matcap sets → translucent object with 2 dynamic states. Big-screen scene: Redshift offline render → static video, camera exported to **JSON**, live **GLTF (150KB)** with cursor-following point light and ~**1.72°** of camera freedom. Video↔WebGL sync: `video.currentTime` unreliable → **binary frame counter encoded into the video, decoded with `readPixels()`**. [confirmed, same]
- **v3** = Awwwards SOTD 2 Oct 2023; awarded elements: Home, Project, About, **Scroll animation**, **Reactive cursor interaction**. [confirmed — awwwards.com/sites/lusion-v3]
- **Scroll architecture is open source:** rather than scroll-jacking, Lusion scrolls the *canvas with the page* so DOM and WebGL stay in sync; fast-scroll clipping fixed with **~25% vertical padding** (or edge blending). Repo: github.com/lusionltd/WebGL-Scroll-Sync, demo webgl-scroll-sync.lusion.co. [confirmed]
- Nav doctrine: "Unlike most of the WebGL experiences out there, our website uses a **long scrolling, one-page navigation** system instead of a full-screen one." Reason for real-time at all: "Most of the production studios out there would use well-staged videos on their websites, but we believe that in order to sell our real-time development capacity... we built our website this way to get shocking reactions." [confirmed, commarts]
- **Lusion Labs** (labs.lusion.co) = the playground, fed by a "Monthly Experiment" tradition; 17 live experiments listed. [confirmed]
- Live-DOM notes (current site): preloader is a **rolling numeric percentage** (`preloader-percent-digit`), resolving to "scroll to explore"; a **PLAY/MUTE** control exists (the site has audio); work index uses **discipline chips** per project (`concept • web • design • development • 3d • animation`); about uses a **cross/plus glyph** as section marker plus `scroll-nav-next-text` ("Next Page") and a doubled "**CONTINUE TO SCROLL**" marquee as an explicit section break; footer splits **hello@ and business@** inboxes and links "R&D: labs.lusion.co". [confirmed — live DOM]
- Consistency doctrine, verbatim: "**visual consistency matters a lot more than individual flashy moments. A beautiful section on its own is not enough.** What makes the experience feel premium is when every section feels like it belongs to the same world." [confirmed — BTS Part 1]

## 3. AI usage — the founder's specific question (fully sourced)

- **Position, verbatim (BTS Part 1):** "we are **not against AI**. Like most people working in creative production today, **we use AI tools regularly**. They are useful for learning, ideation, iteration, and occasionally speeding up parts of the workflow. But... the internet is now full of low effort AI slop, overhyped product narratives, and a lot of visual nonsense pretending to be innovation." [confirmed — blog.lusion.co/oryzo-bts-part-1-7-concept-and-creative-direction]
- **The governing rule (BTS Part 3, section titled "Using AI With a Straight Face"):** "AI was not generating the core idea or the final look. It was helping us quickly test combinations of things we already had. **The source material was ours.** The result was a rough visual check, not a finished asset... It is the difference between using AI to **speed up a decision** and using it to **replace one**." And: "We wanted to use AI exactly as much as it deserved to be used in a project like this, and **not a step more**." [confirmed — blog.lusion.co/oryzo-bts-part-3-7-website-ux-ui-and-illustrations]
- **Where AI was used (Oryzo):** Midjourney for composition/mood exploration of the hero desk scene — once approved internally, work moved to "**full non-AI 3D production**"; Google Flow image generation layered on **their own** 3D renders ("an office mug combined with a photo from an Nvidia press kit"), some becoming final site assets; the water-bear asset via Nano Banana Pro → reference views → **Hunyuan 3D** → refined in ZBrush + procedural detailing; the founder video = Kwan's own VO + static photos + Nano Banana Pro background replacement (their real studio is bright oak) + **ElevenLabs Creatify Aurora** to combine audio+stills (Kling tested and rejected), then a traditional edit/grade/infographics/stock-audio pass. UI toolset: Figma, Rive, Procreate. [confirmed, Parts 1–3]
- **Where AI was NOT used:** coaster and desk assets (traditional modelling/sim) and **all illustrations** — hand-drawn in Procreate as a deliberate "**Human Layer**" to "bring taste, irregularity, and human intent back into the system." [confirmed, Part 3]
- **Humour as craft:** hand-built AI jokes — a six-finger hand (normal hand model, modified + custom rigged) and a yoga instructor whose head spins; "prompting for a 360 degree head spin often does not break the model enough. Asking for **720 degrees** gives you much more cursed results." [confirmed]
- **AI-adjacent releases:** "Oryzo 1", a *fake* open-weight model (OBJ releases, model page, GitHub link, paper reference, BibTeX) — satire of a fictional product, not a real model (a Facebook caption calling it "a new AI-powered product" is a third-party misreading). [confirmed / unclear on the misreading] Client AI work: **Devin AI for Cognition** ("We partnered with Cognition AI to create a modern website for Devin"). [confirmed — lusion.co/projects/devin_ai/]
- **No evidence Lusion sells an AI product**, and no published statement on internal AI coding assistants (Kwan has posted about "vibe coding" with Grok + three.js on LinkedIn; retrieval blocked). [unclear]
- **Habi's own AI story (deliberate, not accidental):** this site is designed and built with AI agents under human direction — including the taste images in `docs/taste/`. Following Lusion's rule, AI here *speeds decisions* (mood boards, composition checks, code scaffolding) and never *replaces* them (identity, copy, credits and the knot mark are hand-made). Worth stating openly in the footer/labs.

## 4. Production workflow (transferable)

- Oryzo = "**a year long internal project**", started early 2025 after a lapse in Monthly Experiments; studied **Opal Camera** and **Daylight Computer**; refused to borrow a famous logo — "It feels more like **borrowing attention than earning it**"; the product had to be generic enough to prove a point; someone picked up an **IKEA cork coaster**. [confirmed, Part 1]
- Client pacing: Porsche Dream Machine = "an intense **3 week production**, we learned, designed, and built **in parallel**"; My Little Storybook = **one month** from the experiment series. [confirmed, Codrops]
- 3D pipeline (Part 2): Houdini (Vellum rigid-body settling, KineFX rigging, VDB booleans, particle/pyro, periodic noise for seamless loops) → Redshift GPU → **Gaussian splatting** because real-time PBR "did not quite reach the visual quality we were aiming for"; tested Jawset Postshot (paid) and Lichtfeld Studio (open source); photogrammetry via RealityScan (~180 images); splats **split into pieces for compositing**. [confirmed]
- "**One Trick Pony Does Not Work**": whole-scene splats failed on fine wood detail and sketch lines; hybrid (splats only for props + desk reflections, simple texture mapping elsewhere) "immediately looked better, even with far fewer points: around **78,233 splats on desktop and 44,683 on mobile**." Also: "At first, we made the classic mistake of trying to be too clever." [confirmed, Part 2]
- Restraint doctrine (Part 3): four principles — "**A realistic image. The product at the centre. Seamless transitions. Humour.**" Then: "**design cannot constantly ask for attention. Its job is to support the content, not compete with it.**" Hence ~**99% of type in a single family** and a **four-colour system** (cream, near-black, muted olive, orange). "Most of the UX work... came down to **deciding what not to do**... The parts of the site that do get loud... only work because everything around them stays relatively quiet." [confirmed]
- No credible findings for their sound-design, QA or frame/poly budgets on current lusion.co — that material lives in unpublished BTS Parts 4–7. [confirmed-absence]

## 5. Section-by-section craft notes (current lusion.co)

| Section | Device | Why it works |
| --- | --- | --- |
| Preloader | rolling percentage digits → "scroll to explore" | counts real work; digits are the brand voice |
| Hero | "Bold Ideas, Brought to Life" + two exits ("Our Approach", "Play Reel") | one claim, two doors |
| Work index | 12 projects with discipline chips | chips do the categorising a nav would otherwise do |
| About | cross/plus glyph markers, "Next Page" scroll-nav, long pan | scroll becomes travel with wayfinding |
| Section breaks | doubled "CONTINUE TO SCROLL" marquee | resets the eye, paces the film |
| Audio | PLAY/MUTE control | sound is opt-in, never ambush |
| Footer | split hello@/business@, "R&D: labs.lusion.co" | the exit points at the R&D muscle |

Earlier teardown additions (techniques we mirror): ~4200vh tunnel fly-through; ~950vw horizontal pan with face-cursor; diagonal logo carousel; 3D-flip capability cards; filmstrip project overlay; cursor-scrubbed footer; interstitial NEXT strips.

## 6. ubernatural.io

- Dubai-based global design studio; legal entity Advanced Design Technologies Ltd; co-founder Ivan Shmalenko. Awwwards-listed. [confirmed — ubernatural.io · awwwards.com/ubernatural]
- **Own-site stack: Next.js** (Turbopack, CSS Modules); **no three.js/WebGL in the served HTML** — motion is CSS/DOM plus canvas accents. Client work frequently Framer. [confirmed]
- **The most stealable finding — a shared spring token, verbatim:** `--spring: 0.81s` with `--spring-ease: linear(0 0%, 0.02 2.5%, 0.072 5%, 0.144 7.5%, 0.227 10%, 0.316 12.5%, 0.406 15%, 0.492 17.5%, 0.573 20%, 0.647 22.5%, 0.713 25%, 0.77 27.5%, 0.82 30%, 0.863 32.5%, 0.898 35%, 0.927 37.5%, 0.951 40%, 0.969 42.5%, 0.984 45%, 0.995 47.5%, 1.003 50%, 1.008 52.5%, 1.012 55%, 1.014 57.5%, 1.015 60% … 1 100%)` — ~1.5% overshoot peaking at 60% of duration, settling over 0.81s, applied to *every* entry animation so the whole site shares one physics. [confirmed — served CSS]
- /works: 44 video `poster` rows + 26 draggable hooks in a drag-scrollable track. **The "cylinder carousel" is not verifiable in the served HTML** (no perspective/translateZ tokens) — most likely a 2D drag track with spring easing, not a 3D cylinder. Our wardrobe may use a real 3D cylinder, but should *feel* like this. [confirmed / unclear]
- **AI in their process (more explicit than Lusion's):** AI-generated brief questions before calls; clients review ~150 references to calibrate taste; goal = first-concept approval with no revisions. **Brand generators**: internal code tools ("an image or video goes in, and the final look comes out"), one built in a day, claimed to save **100 hours a week**; value framed as "the hire they didn't have to make". [confirmed — ubernatural.io blog]
- **Launch checklist (8):** semantic headings; useful alt text; Search Console + request indexing; unique clickable titles; an **`llms.txt`** for AI agents; move heavy assets to Cloudflare (R2/Images/CDN) before traffic; test in **Instagram, X and Telegram in-app browsers**; Lighthouse + "**keep blur to a minimum**" — one site went **Lighthouse 32 → 88** by minimising CSS blur. [confirmed — ubernatural.io blog]

## 7. Transferable lessons for a tiny solo studio

1. Steal doctrine, not assets: "the pipeline follows the idea".
2. One typeface, four colours; ~99% of type in one family.
3. Design by subtraction — most UX work is deciding what not to do.
4. Consistency beats hero moments; budget hours for the *transitions between* sections.
5. Bake simulation offline, blend at runtime (220KB gzipped cloth).
6. VAT maths + three fixes: 11 keys/66 frames; 16-bit int + divider; skip PNG optimisers when precision matters.
7. Define the mobile tier with real numbers up front (4,096→1,024 verts; 78,233→44,683 splats; 983KB→246KB).
8. Don't use one technique everywhere (hybrid splats looked better with fewer points).
9. Not everything needs real-time: pre-render video + JSON camera + 150KB live GLTF + 1.72° look-around.
10. Don't scroll-jack: scroll the canvas with the page, +25% vertical padding; one long-scroll page keeps native scroll/back/selection.
11. Keep a Labs page: monthly experiments = R&D + hiring funnel + content engine.
12. Use AI to speed a decision, never to replace one; keep identity and illustration hand-made ("Human Layer").
13. Commit fully to a bit: "The idea is ridiculous. The craft is not."
14. Adopt ubernatural's spring token verbatim as the single entry-physics token.
15. Copy their launch checklist; kill CSS blur (32 → 88 Lighthouse).
16. Make the portfolio site itself the case study: "we built our website this way to get shocking reactions."
