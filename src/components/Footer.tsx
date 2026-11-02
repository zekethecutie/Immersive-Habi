import Logo from './Logo'
import Marquee from './Marquee'
import { curtainTo } from '../lib/curtain'

/**
 * Footer — the colophon, and the credits done properly.
 *
 * This site takes real, deliberate inspiration from lusion.co, and every
 * freely-licensed typeface and technique we adopted is named here with a link
 * to its source. Naming the choices is the honest version of "inspired by".
 */
const CREDITS: Array<{ label: string; text: string; href?: string }> = [
  {
    label: 'design inspiration',
    text: 'lusion.co',
    href: 'https://lusion.co',
  },
  {
    label: 'display & body',
    text: 'General Sans — Fontshare',
    href: 'https://www.fontshare.com/fonts/general-sans',
  },
  {
    label: 'mono',
    text: 'IBM Plex Mono — IBM, OFL',
    href: 'https://fonts.google.com/specimen/IBM+Plex+Mono',
  },
]

export default function Footer() {
  return (
    <footer className="relative overflow-hidden border-t border-line">
      <Marquee speed={32} className="py-6">
        <span className="u-display bg-gradient-to-r from-iris via-lilac to-coral bg-clip-text px-2 text-[7vw] leading-none text-transparent sm:text-[4vw]">
          habi — web design & development
        </span>
      </Marquee>

      <div className="mx-auto flex max-w-[76rem] flex-col gap-10 border-t border-line px-5 py-10 sm:px-8 lg:flex-row lg:items-end lg:justify-between">
        <div className="flex flex-col gap-3">
          <Logo />
          <span className="u-mono text-[0.8rem] text-ink-faint">
            © {new Date().getFullYear()} — woven in the philippines
          </span>
        </div>

        <div className="flex flex-wrap gap-x-10 gap-y-6">
          {CREDITS.map((c) => (
            <div key={c.label} className="flex flex-col gap-1">
              <span className="u-label text-ink-faint">{c.label}</span>
              {c.href ? (
                <a
                  href={c.href}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="u-mono text-[0.85rem] text-ink-soft underline decoration-line underline-offset-4 transition-colors hover:text-iris hover:decoration-iris"
                >
                  {c.text} ↗
                </a>
              ) : (
                <span className="u-mono text-[0.85rem] text-ink-soft">{c.text}</span>
              )}
            </div>
          ))}

          <div className="flex flex-col gap-1">
            <span className="u-label text-ink-faint">built with</span>
            <span className="u-mono text-[0.85rem] text-ink-soft">
              react · three.js · gsap · lenis
            </span>
          </div>

          <button
            onClick={() => curtainTo(0)}
            className="u-mono self-end text-[0.85rem] text-ink-soft transition-colors hover:text-iris"
          >
            back to top ↑
          </button>
        </div>
      </div>

      {/* The plain-spoken version, in the page itself rather than buried in a
          file nobody opens. */}
      <div className="border-t border-line px-5 py-5 sm:px-8">
        <p className="u-mono mx-auto max-w-[76rem] text-[0.76rem] leading-relaxed text-ink-faint">
          An independent studio site, not affiliated with or endorsed by Lusion.
          Its continuous WebGL world, scroll dive and mono-set metadata are
          ideas we borrowed openly from{' '}
          <a
            href="https://lusion.co"
            target="_blank"
            rel="noreferrer noopener"
            className="text-ink-soft underline decoration-line underline-offset-4 transition-colors hover:text-iris"
          >
            lusion.co
          </a>
          ; every shape, shader and word on this page is written from scratch.
          lusion.co sets its own site in Aeonik, which is a commercial licence —
          so we use General Sans in its place, and load IBM Plex Mono, the same
          freely-licensed mono they use.
        </p>
      </div>
    </footer>
  )
}
