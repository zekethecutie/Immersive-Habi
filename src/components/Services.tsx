import SectionHead from './SectionHead'
import { Magnetic, RevealUp } from './Reveal'
import { CONTACT_READY } from '../lib/contact'

const INCLUDED = [
  'a discovery and strategy session',
  'art direction and a brand refresh',
  'custom design, no templates',
  'a hand-built, hand-tuned front end',
  'a motion and micro-interaction pass',
  'editable content, set up for you',
  'a performance and accessibility audit',
  'launch, then thirty days of care',
]

const ALSO = [
  ['brand and identity', 'naming, marks, systems, guidelines'],
  ['motion and interaction', 'scroll choreography, 3d, prototypes'],
  ['content and copy', 'voice, messaging, editorial direction'],
  ['ongoing partnership', 'retainers, iteration, growth work'],
]

/**
 * Services — deliberately narrow.
 * One productized offer leads (the wedge that funds everything else); the
 * wider capability list sits clearly secondary.
 */
export default function Services() {
  return (
    <section className="relative px-5 py-24 sm:px-8 sm:py-36">
      <div className="mx-auto max-w-[76rem]">
        <SectionHead
          id="services"
          kicker="what we offer"
          title="one thing, done completely."
          intro="We lead with a single fixed-scope engagement because that's what we can guarantee. Everything else grows out of it, never the other way around."
        />

        <div className="mt-14 grid grid-cols-1 gap-8 lg:mt-20 lg:grid-cols-12 lg:gap-10">
          {/* The wedge */}
          <RevealUp className="lg:col-span-7">
            <div className="u-shadow-lift relative overflow-hidden rounded-[1.75rem] border border-line bg-surface p-8 sm:p-12">
              <div
                className="pointer-events-none absolute inset-0"
                style={{
                  background:
                    'linear-gradient(140deg, rgba(240,241,250,0.055), rgba(240,241,250,0.015) 50%, rgba(240,241,250,0.04))',
                }}
              />

              <div className="relative flex flex-wrap items-center justify-between gap-4">
                <span className="inline-flex items-center gap-2 rounded-full bg-iris/10 px-4 py-1.5 text-[0.8rem] font-semibold text-iris">
                  the weave sprint
                </span>
                <span className="text-[0.82rem] font-medium text-ink-faint">10 working days</span>
              </div>

              <h3 className="u-display relative mt-7 text-[2.2rem] leading-[1.05] sm:text-[3.2rem]">
                a complete website,
                <br />
                <span className="text-ink-faint">woven in ten days.</span>
              </h3>

              <p className="relative mt-6 max-w-[46ch] text-[1rem] leading-relaxed text-ink-soft">
                Fixed scope, fixed quote, fixed date. The number comes from a
                conversation, not a price tag, and you know it before we start,
                not after.
              </p>

              <ul className="relative mt-8 grid grid-cols-1 gap-x-8 gap-y-3 sm:grid-cols-2">
                {INCLUDED.map((item) => (
                  <li key={item} className="flex items-start gap-3 text-[0.92rem] text-ink-soft">
                    <span className="mt-[0.5em] block h-1.5 w-1.5 shrink-0 rounded-full bg-iris" />
                    {item}
                  </li>
                ))}
              </ul>

              <div className="relative mt-10 flex flex-wrap items-center justify-between gap-6 border-t border-line pt-7">
                <div>
                  <span className="block text-[0.82rem] font-medium text-ink-faint">
                    what it costs
                  </span>
                  <span className="u-display text-[1.35rem] leading-none">
                    scoped and quoted after a consultation.
                  </span>
                </div>
                <Magnetic strength={0.22}>
                  {CONTACT_READY ? (
                    <a
                      href="#contact"
                      className="inline-flex rounded-full bg-ink px-7 py-4 text-[0.92rem] font-medium text-bg transition-all duration-300 hover:bg-ink-soft hover:shadow-xl hover:shadow-ink/20 active:scale-95"
                    >
                      book a sprint
                    </a>
                  ) : (
                    <span className="inline-flex rounded-full border border-line px-7 py-4 text-[0.92rem] font-medium text-ink-faint">
                      not booking yet
                    </span>
                  )}
                </Magnetic>
              </div>
            </div>
          </RevealUp>

          {/* Secondary capabilities */}
          <RevealUp delay={0.1} className="lg:col-span-5">
            <span className="text-[0.82rem] font-medium text-ink-faint">also weaving</span>
            <div className="mt-5 flex flex-col gap-2">
              {ALSO.map(([name, desc]) => (
                <div
                  key={name}
                  className="group rounded-2xl border border-line bg-surface/60 p-5 transition-all duration-300 hover:-translate-y-0.5 hover:border-iris/40 hover:bg-surface"
                >
                  <div className="flex items-baseline justify-between gap-4">
                    <h4 className="u-display text-[1.25rem] transition-colors group-hover:text-iris">
                      {name}
                    </h4>
                    <span className="text-ink-faint transition-all duration-300 group-hover:translate-x-1 group-hover:text-iris">
                      →
                    </span>
                  </div>
                  <p className="mt-1 text-[0.88rem] text-ink-faint">{desc}</p>
                </div>
              ))}
            </div>

            <p className="mt-6 max-w-[36ch] text-[0.85rem] leading-relaxed text-ink-faint">
              engaged alongside a sprint, or on their own once we have earned
              the relationship.
            </p>
          </RevealUp>
        </div>
      </div>
    </section>
  )
}
