import { RevealUp } from './Reveal'
import { Rule } from './FlowLines'

type Lab = {
  id: string
  title: string
  status: 'live' | 'in progress' | 'r&d' | 'quiet'
  note: string
  accent: string
}

const LABS: Lab[] = [
  {
    id: 'loom',
    title: 'loom',
    status: 'live',
    note: 'The woven cursor field and the knot on this page. Real-time interlacing and a physical-material torus knot, with no engine heavier than the browser.',
    accent: '#f0f1fa',
  },
  {
    id: 'warp',
    title: 'warp speed',
    status: 'in progress',
    note: 'Type that stretches with how fast you scroll and settles when you stop reading. The display face on this page already carries a first version of it.',
    accent: '#c2c3cf',
  },
  {
    id: 'selvedge',
    title: 'selvedge',
    status: 'r&d',
    note: 'A page transition where the outgoing view unravels and the incoming one is woven in. The thread curtain between sections here is the working prototype.',
    accent: '#8f909b',
  },
  {
    id: 'bench',
    title: 'the bench',
    status: 'quiet',
    note: 'Nothing else is in progress right now. When an experiment earns its own page, it appears here instead of a placeholder.',
    accent: '#6d6d78',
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
          <span className="text-[0.8rem] font-medium text-white/50">labs</span>
          <span className="h-px flex-1 bg-white/15" />
        </div>

        <h2 className="u-display mt-8 text-section sm:mt-12">research, in public.</h2>

        <p className="mt-6 max-w-[50ch] text-lede leading-[1.4] font-medium text-white/70">
          Every technique we sell, we prove here first. This is where the
          collective breaks things on purpose, so clients never pay for our
          learning curve.
        </p>

        <div className="mt-14 grid grid-cols-1 gap-5 sm:mt-20 sm:grid-cols-2">
          {LABS.map((l, i) => (
            <RevealUp key={l.id} delay={i * 0.06}>
              <article className="group h-full rounded-[1.5rem] border border-white/12 bg-white/[0.07] p-7 backdrop-blur-md transition-all duration-500 hover:-translate-y-1.5 hover:border-white/25 hover:bg-white/[0.10] sm:p-9">
                <span
                  className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[0.72rem] font-semibold"
                  style={{ color: l.accent, backgroundColor: `${l.accent}1f` }}
                >
                  <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: l.accent }} />
                  {l.status}
                </span>

                <h3 className="u-display mt-6 text-[2rem] leading-none sm:text-[2.6rem]">
                  {l.title}
                </h3>

                <p className="mt-4 max-w-[40ch] text-[0.95rem] leading-relaxed text-white/60">
                  {l.note}
                </p>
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
            <div className="relative">
              <p className="u-display text-[clamp(2.4rem,6vw,4.4rem)] leading-[0.96] text-white">
                go on,
                <br />
                poke it.
              </p>
              <Rule className="mt-6 max-w-[22rem] bg-white/20" delay={0.25} />
            </div>

            <p className="mt-9 max-w-[42ch] text-lede leading-[1.4] font-medium text-white/70">
              A soft body running a spring simulation in real time. It squashes
              toward your cursor and stretches with how fast you scroll, drawn
              live every frame from maths, normals and light.
            </p>
          </div>

          {/* Right column left empty on purpose: that's where the blob lives. */}
          <div className="hidden lg:col-span-6 lg:block" aria-hidden />
        </div>
      </div>
    </section>
  )
}
