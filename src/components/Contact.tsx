import { Magnetic, RevealLines, RevealUp } from './Reveal'
import { CONTACT_EMAIL, CONTACT_READY, SOCIALS } from '../lib/contact'

/**
 * Contact — the closing argument.
 * Airy and light, bookending the hero. One enormous invitation, and beneath it
 * either a real address or a plain admission that there isn't one yet.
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
          <span className="text-[0.8rem] font-medium text-ink-faint">contact</span>
          <span className="h-px flex-1 bg-line" />
        </div>

        <RevealLines className="u-display mt-10 text-hero leading-[0.98] sm:mt-14" stagger={0.09}>
          let's weave something.
        </RevealLines>

        <RevealUp delay={0.18} className="mt-10 flex flex-wrap items-center gap-x-7 gap-y-4">
          {CONTACT_READY ? (
            <Magnetic strength={0.2}>
              <a
                href={`mailto:${CONTACT_EMAIL}`}
                data-cursor-label="say hi"
                className="inline-flex items-center gap-3 rounded-full bg-ink px-8 py-5 text-[1rem] font-medium text-bg transition-all duration-300 hover:bg-ink-soft hover:shadow-2xl hover:shadow-ink/25 active:scale-95"
              >
                {CONTACT_EMAIL}
                <span>→</span>
              </a>
            </Magnetic>
          ) : (
            <span className="inline-flex items-center rounded-full border border-line px-8 py-5 text-[1rem] font-medium text-ink-faint">
              no address yet
            </span>
          )}
        </RevealUp>

        <RevealUp delay={0.24} className="mt-8 max-w-[46ch]">
          <p className="text-[1rem] leading-relaxed text-ink-soft">
            {CONTACT_READY ? (
              <>
                Tell us what you are trying to make and where it is stuck. We
                answer everything ourselves, usually within a working day.
              </>
            ) : (
              <>
                We have not published a way to reach the studio yet. This is the
                work, made in public. The address goes here the moment we start
                taking enquiries.
              </>
            )}
          </p>
        </RevealUp>

        <RevealUp delay={0.3} className="mt-14 flex flex-wrap items-center gap-x-8 gap-y-3">
          <span className="text-[0.85rem] text-ink-soft">philippines, gmt+8</span>
          {SOCIALS.map((s) => (
            <a
              key={s.href}
              href={s.href}
              target="_blank"
              rel="noreferrer noopener"
              className="text-[0.85rem] text-ink-soft underline decoration-line underline-offset-4 transition-colors hover:text-ink"
            >
              {s.label}
            </a>
          ))}
        </RevealUp>
      </div>
    </section>
  )
}
