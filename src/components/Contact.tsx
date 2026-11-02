import { Magnetic, RevealLines, RevealUp } from './Reveal'

/**
 * Contact — the closing argument.
 * Airy and light, bookending the hero. One enormous invitation in gradient
 * type, one address, no form friction, no metadata grid.
 */
export default function Contact() {
  return (
    <section
      id="contact"
      className="relative flex min-h-[88svh] scroll-mt-24 flex-col justify-center overflow-hidden px-5 py-28 sm:px-8"
    >
      {/* Soft focal glow behind the invitation */}
      <div
        className="u-glow absolute top-1/2 left-1/2 h-[70vw] w-[70vw] -translate-x-1/2 -translate-y-1/2"
        style={{
          background:
            'radial-gradient(circle, rgba(240,241,250,0.09) 0%, rgba(240,241,250,0.035) 45%, transparent 68%)',
        }}
      />

      <div className="relative z-10 mx-auto w-full max-w-[76rem]">
        <div className="flex items-center gap-4 border-t border-line pt-4">
          <span className="text-[0.78rem] font-semibold text-iris tabular-nums">06</span>
          <span className="h-px flex-1 bg-line" />
          <span className="text-[0.78rem] font-medium tracking-[0.1em] text-ink-faint uppercase">
            contact
          </span>
        </div>

        <RevealLines className="u-display mt-10 text-hero leading-[0.98] sm:mt-14" stagger={0.09}>
          let's weave something.
        </RevealLines>

        <RevealUp delay={0.18} className="mt-10 flex flex-wrap items-center gap-x-7 gap-y-4">
          <Magnetic strength={0.2}>
            <a
              href="mailto:hello@habi.studio"
              data-cursor-label="say hi"
              className="inline-flex items-center gap-3 rounded-full bg-ink px-8 py-5 text-[1rem] font-medium text-bg transition-all duration-300 hover:bg-ink-soft hover:shadow-2xl hover:shadow-ink/25 active:scale-95"
            >
              hello@habi.studio
              <span>→</span>
            </a>
          </Magnetic>

          <span className="u-label max-w-[14ch] text-ink-faint">
            one email.
            <br />
            that's it.
          </span>
        </RevealUp>

        <RevealUp delay={0.26} className="mt-14 flex flex-wrap items-center gap-x-8 gap-y-3">
          <span className="u-mono text-[0.85rem] text-ink-soft">
            replies within one working day
          </span>
          <span className="hidden h-3 w-px bg-line sm:block" />
          <span className="u-mono text-[0.85rem] text-ink-soft">philippines · gmt+8</span>
          <span className="hidden h-3 w-px bg-line sm:block" />
          <span className="u-mono text-[0.85rem] text-ink-soft">
            linkedin · instagram · github
          </span>
          <span className="hidden h-3 w-px bg-line sm:block" />
          <span className="u-mono text-[0.85rem] text-ink-faint">est. 2026</span>
        </RevealUp>
      </div>
    </section>
  )
}
