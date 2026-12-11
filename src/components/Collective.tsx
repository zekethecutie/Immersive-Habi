import SectionHead from './SectionHead'
import { RevealLines, RevealUp } from './Reveal'

const ROLES = [
  ['direction', 'concept, art direction, the argument'],
  ['design', 'interfaces, identity, type, layout'],
  ['build', 'front end, motion, performance'],
  ['motion', 'interaction, 3d, choreography'],
  ['voice', 'copy, messaging, editorial'],
]

/**
 * Collective — the honest About.
 * Carries the studio's point of view (a dig at interchangeable agency sites)
 * and states plainly that this is a young distributed team.
 */
export default function Collective() {
  return (
    <section className="relative px-5 py-24 sm:px-8 sm:py-36">
      <div className="mx-auto max-w-[76rem]">
        <SectionHead id="collective" kicker="the collective" title="a loom, not a ladder." />

        {/* The POV */}
        <RevealLines
          className="u-display mt-12 max-w-[22ch] text-display leading-[1.05] sm:mt-20"
          stagger={0.08}
        >
          open ten agency sites. close your eyes. name one.
        </RevealLines>

        <div className="mt-10 grid grid-cols-1 gap-8 lg:mt-16 lg:grid-cols-12 lg:gap-12">
          <RevealUp className="lg:col-span-6">
            <p className="max-w-[48ch] text-lede leading-[1.4] font-medium text-ink-soft">
              You can't, because they're the same site wearing ten logos. Same
              hero, same three-word values, same stock handshake. We think
              that's a failure of nerve, not of budget, and we'd rather be
              strange and remembered than polished and forgotten.
            </p>
            <p className="mt-6 max-w-[48ch] text-[1rem] leading-relaxed text-ink-soft">
              habi is a distributed collective of designers, developers and
              writers who met while building things for themselves. We work the
              way a loom works: different hands on different threads, one cloth
              at the end. No account managers between you and the people making
              the work.
            </p>
          </RevealUp>

          <RevealUp delay={0.1} className="lg:col-span-6">
            <div className="u-shadow-soft relative overflow-hidden rounded-[1.5rem] border border-line bg-surface p-8 sm:p-10">
              <div
                className="pointer-events-none absolute inset-0"
                style={{
                  background:
                    'linear-gradient(150deg, rgba(240,241,250,0.05), rgba(240,241,250,0.018) 60%, transparent)',
                }}
              />
              <span className="relative inline-flex rounded-full bg-mint/12 px-4 py-1.5 text-[0.8rem] font-semibold text-mint">
                yes, we're young.
              </span>
              <p className="relative mt-5 text-[1rem] leading-relaxed text-ink-soft">
                The collective skews early-twenties and younger. Some people
                hear that and walk away, and we would rather they know it up
                front. We grew up inside the internet we are asking to build
                for, we ship fast, we learn in public, and we have not yet
                learned to make safe, interchangeable work. We consider that
                last part a feature.
              </p>
              <p className="relative mt-4 text-[1rem] leading-relaxed text-ink-soft">
                And because we started as a community of creatives rather than a
                company, the bench is real: when a project needs a motion
                designer or an illustrator, we draw from people we've already
                built beside.
              </p>
            </div>
          </RevealUp>
        </div>

        {/* Roles as soft chips, not a systemic grid */}
        <RevealUp className="mt-14 sm:mt-20">
          <div className="flex flex-wrap gap-3">
            {ROLES.map(([role, desc]) => (
              <div
                key={role}
                className="group rounded-full border border-line bg-surface/70 py-2.5 pr-5 pl-5 transition-all duration-300 hover:-translate-y-0.5 hover:border-iris/40 hover:bg-surface"
              >
                <span className="u-display text-[1.05rem] transition-colors group-hover:text-iris">
                  {role}
                </span>
                <span className="ml-2 text-[0.82rem] text-ink-faint">{desc}</span>
              </div>
            ))}
          </div>
        </RevealUp>
      </div>
    </section>
  )
}
