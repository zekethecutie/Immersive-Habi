# habi

The website for habi, a small studio that designs and builds websites, identities
and motion. It is a single page with one continuous WebGL world running behind
it, so scrolling travels through a scene rather than swapping illustrations.

This repository is the site itself. Everything in it is real: the work shown is
work the studio commissioned for itself, the models are credited downloads, and
nothing is invented to look impressive.

## Running it

```bash
npm install
npm run dev
```

Then open the printed local address. `npm run build` produces the deployable
`dist/`, and `npm run lint` runs oxlint.

The dev server is heavy on first load because five WebGL contexts compile their
shaders in sequence. On a machine without a GPU the browser falls back to
SwiftShader, which is slower still. This is expected, not a hang.

## How it is put together

React 19 and TypeScript on Vite, styled with Tailwind v4 in CSS-first mode.
Every colour, font and spacing decision lives as a token in `src/index.css`, so
the whole site recolours from one block. Motion is GSAP and ScrollTrigger over
Lenis smooth scroll. The 3D is react-three-fiber with drei and three.js.

`src/components/` holds one file per section of the page. `src/lib/` holds the
shared machinery: the scroll store, the page transition curtain, the quality
tier picker, sound, and `credits.ts`, which records where every downloaded model
came from and under what licence.

`docs/` is the working record: the vision and taste references, the architecture
notes, the workflows for the dev server and the model pipeline, per-section
status, the research behind the direction, and the style revision spec. Read
`docs/00-HANDOFF.md` first if you are picking this up.

## What is deliberately not here

There is no client list, because there are no clients yet. There are no
testimonials, no award badges, and no prices on the page. Where a section has
nothing honest to show, it says so rather than filling the gap.

The studio is inspired by lusion.co and ubernatural.io. No files, models, videos,
copy or marks from either have been used. Techniques and approach are borrowed
freely and credited openly; assets are not.
