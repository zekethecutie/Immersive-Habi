# SECTION STATUS (frozen 2026-10-29)

> Canonical index order = DOM order in `App.tsx`. Current code has numbering drift
> (`Services` says 03, `Space` says 04, `Wardrobe` says 05, `Collective` says 05) —
> the revision renumbers everything to the canonical column below in one pass.
> Taste targets: `docs/taste/*.png`.

| # | Section | Component | State | Taste target | Next |
| --- | --- | --- | --- | --- | --- |
| 00 | intro | `Loader.tsx` | **Good.** v3 verified headless: pixel build → crisp resolve → 3s hold → knot draw-on → lift; truthful counter, ≥10 gate, ASMR. | `01-intro.png` | Restyle only: keep sequence, apply mono/ink tokens; keep no-grid, no-colour rule. |
| 01 | hero | `Hero.tsx` | **Edited, unverified.** Sprint-slots chip removed; all-in-one role line; monochrome CTA. Reads light-mode-generic. | `02-hero.png` | Flip to near-black; type 2 lines at ~13vw; knot render behind type (KITSUNE occlusion); thread hairline; mono index. |
| 02 | selected work | `Work.tsx` (index + stairwell + case modal) | **Mixed.** Case modal copy is honest and strong; staircase carousel is broken-feeling (#52). | `03-work-index.png`, `04-work-detail.png` | Index → hairline rows with hover inversion; stairwell → centred helix, curved cards, slower scroll; modal → sticky mono meta table + pull quote. |
| 03 | labs | `Labs.tsx` | **Weak.** Reads as a list; not the live bench it should be (#44/#53). | `05-labs.png` | Rebuild as specimen-drawer grid with live thumbnails + mono readouts; content-driven later from admin (#34). |
| 04 | the dive | `Space.tsx` | **Good bones, unfinished polish.** Lensing + rabbit + stages work; disk doesn't spin, glow too shy, gates not bouncy, onigiri intrudes, spirals/errie/backrooms missing (#58). | `06-dive.png` | Execute Q2 in `00-HANDOFF.md` exactly (landmarks given). |
| 05 | the offer | `Services.tsx` | **Edited, unverified.** Price number removed correctly; layout still light-mode card. | `07-services.png` | Rebuild as the hanging ID-badge card: punched slot, strap, included list, "scoped and quoted after a consultation.", pill CTA; right column = three quiet capability rows. |
| 06 | wardrobe | `Wardrobe.tsx` | **Working** carousel; needs the vitrine look + drag affordance. | `08-wardrobe.png` | Plinths + single key light + long shadows; rail markers; drag-to-rotate hint; keep cylinder-carousel idea from ubernatural. |
| 07 | process | `Process.tsx` | **Working** pinned morph; word morph should pixel-scatter like the intro. | `09-process.png` | Unify morph language with intro (pixel scatter), vertical node timeline on left, active-step copy on right. |
| 08 | collective | `Collective.tsx` | **To rebuild** (#45). Honest about copy is right; water-wave visual is not. | `10-collective.png` | Team as hanging ID badges with dithered B/W portraits, different hang heights/rotations. |
| 09 | contact | `Contact.tsx` | **Plain.** | `11-contact.png` | Intake-sheet badge form: hairline inputs, budget chips (no numbers beyond ranges — confirm with founder), pill submit; left column big "start a project." |
| — | footer | `Footer.tsx` | **To rebuild** (#55). Credits structure exists and is good. | `12-footer.png` | Giant 22vw wordmark, three hairline columns incl. credits ("inspired by lusion.co"), marquee band of the tagline, sound toggle. |
| — | chrome | `Nav/Cursor/ThreadRail/ThreadCurtain` | **Working.** | `13-chrome.png` | Nav → floating charcoal pill on scroll; cursor ring with mono word inside; rail marker + %; keep woven curtain. |
| — | mobile | all | **Weak** (#42). | `14-mobile.png` | Full mobile pass after desktop revision lands; verify with probes at 390×844. |
| — | tokens | `index.css @theme` | Monochrome-on-light. | `00-style-board.png` | Flip base to near-black per `06-STYLE-REVISION.md` §3 (single `@theme` edit + surface classes). |

## Open cross-cutting tasks

- #34 admin/CMS for Work+Labs content · #35 per-section audio with credits · #41 Lusion-grade text animations + clutter removal · #46 surface `credits.ts` in UI (ask founder for pending Sketchfab links) · #47 immersive-experience skill · #51 rabbit past the dive · #53 labs from admin · #59 GLB texture re-export.
