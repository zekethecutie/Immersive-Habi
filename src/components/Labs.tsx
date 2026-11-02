import { RevealUp } from './Reveal'
import { Rule } from './FlowLines'

type Lab = {
  id: string
  title: string
  status: 'live' | 'in progress' | 'r&d'
  note: string
  tech: string
  accent: string
}

const LABS: Lab[] = [
  {
    id: 'lab-01',
    title: 'loom',
    status: 'live',
    note: 'The woven cursor field and knot on this site — real-time interlacing and a physical-material torus knot, no heavy engine.',
    tech: 'webgl · canvas · gsap',
    accent: '#f0f1fa',
  },
  {
    id: 'lab-02',
    title: 'splat',
    status: 'r&d',
    note: 'Capturing real objects with a phone camera as gaussian splats and shipping them to the web. Product photography without a studio.',
    tech: 'gaussian splatting · three.js',
    accent: '#8f909b',
  },
  {
    id: 'lab-03',
    title: 'warp speed',
    status: 'in progress',
    note: 'Variable-font choreography driven by scroll velocity — type stretches and settles with how fast you read.',
    tech: 'variable fonts · gsap',
    accent: '#c2c3cf',
  },
  {
    id: 'lab-04',
    title: 'selvedge',
    status: 'r&d',
    note: 'A page-transition system where the outgoing page unravels and the incoming one is woven in. Edge finishing, literally.',
    tech: 'view transitions · shaders',
    accent: '#8f909b',
  },
]

/**
 * Labs — the studio's R&D index, set on deep ink so the page has a dark,
 * immersive movement. Borrowed strategy from Lusion: with no clients yet,
 * published experiments ARE the portfolio — and the pipeline.
 */
export default function Labs() {
  return (
    <section id="labs" className="relative overflow-hidden px-5 py-24 text-white sm:px-8 sm:py-36">
      {/* Background is the shared world: Ambient darkens to ink here and the
          WebGL knot recentres behind these cards. No local background. */}
      <div className="relative mx-auto max-w-[76rem]">
        <div className="flex items-center gap-4 border-t border-white/15 pt-4">
          <span className="text-[0.78rem] font-semibold text-iris-soft tabular-nums">02</span>
          <span className="h-px flex-1 bg-white/15" />
          <span className="text-[0.78rem] font-medium tracking-[0.1em] text-white/50 uppercase">
            habi labs
          </span>
        </div>

        <h2 className="u-display mt-8 text-section sm:mt-12">research, in public.</h2>

        <p className="mt-6 max-w-[50ch] text-lede leading-[1.4] font-medium text-white/70">
          Every technique we sell, we prove here first. Labs is where the
          collective breaks things on purpose — so clients never pay for our
          learning curve.
        </p>

        <div className="mt-14 grid grid-cols-1 gap-5 sm:mt-20 sm:grid-cols-2">
          {LABS.map((l, i) => (
            <RevealUp key={l.id} delay={i * 0.06}>
              <article data-cursor-label="open" className="group h-full rounded-[1.5rem] border border-white/12 bg-white/[0.07] p-7 backdrop-blur-md transition-all duration-500 hover:-translate-y-1.5 hover:border-white/25 hover:bg-white/[0.10] sm:p-9">
                <div className="flex items-center justify-between gap-4">
                  <span className="text-[0.75rem] font-medium tracking-[0.1em] text-white/40 uppercase">
                    {l.id}
                  </span>
                  <span
                    className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[0.72rem] font-semibold"
                    style={{ color: l.accent, backgroundColor: `${l.accent}1f` }}
                  >
                    <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: l.accent }} />
                    {l.status}
                  </span>
                </div>

                <h3 className="u-display mt-6 text-[2rem] leading-none sm:text-[2.6rem]">
                  {l.title}
                </h3>

                <p className="mt-4 max-w-[40ch] text-[0.95rem] leading-relaxed text-white/60">
                  {l.note}
                </p>

                <span className="mt-6 block text-[0.78rem] font-medium tracking-[0.08em] text-white/40">
                  {l.tech}
                </span>
              </article>
            </RevealUp>
          ))}
        </div>

        {/* Play strip — the shared world stages a jelly soft-body behind this
            (Scene > JellyBlob, keyed to #play). Caption left, blob right. */}
        <div
          id="play"
          className="relative mt-20 grid min-h-[92svh] items-center gap-10 sm:mt-28 lg:grid-cols-12"
        >
          <div className="lg:col-span-6">
            <span className="u-label text-iris-soft">soft-body · live in your browser</span>

            <div className="relative mt-5">
              <p className="u-display text-[clamp(2.4rem,6vw,4.4rem)] leading-[0.96] text-white">
                go on,
                <br />
                poke it.
              </p>
              <Rule className="mt-6 max-w-[22rem] bg-white/20" delay={0.25} />
            </div>

            <p className="mt-9 max-w-[42ch] text-lede leading-[1.4] font-medium text-white/70">
              A soft-body blob running a spring simulation in real time — it
              squashes toward your cursor and stretches with how fast you scroll.
              No video, no pre-render, no trick. Just math, normals and light,
              drawn live every frame.
            </p>

            <span className="u-mono mt-7 block text-[0.78rem] text-white/40">
              three.js · distort shader · spring physics · iridescent pbr
            </span>
          </div>

          {/* Right column left empty on purpose: that's where the blob lives. */}
          <div className="hidden lg:col-span-6 lg:block" aria-hidden />
        </div>
      </div>
    </section>
  )
}
