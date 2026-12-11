import Logo from './Logo'
import Marquee from './Marquee'
import { curtainTo } from '../lib/curtain'
import { CREDITS, CREDITS_PENDING } from '../lib/credits'
import { CONTACT_EMAIL, CONTACT_READY } from '../lib/contact'

/**
 * Turn the URLs inside a verbatim licence notice into real links without
 * rewriting a single word of it. The notice is what the licence asks for, so
 * it is reproduced exactly and only made clickable.
 */
const URL = /https?:\/\/[^\s)]+/g

function Notice({ text }: { text: string }) {
  const parts = text.split(URL)
  const links = text.match(URL) ?? []
  return (
    <p className="text-[0.72rem] leading-relaxed text-ink-faint [overflow-wrap:anywhere]">
      {parts.map((part, i) => (
        <span key={i}>
          {part}
          {links[i] && (
            <a
              href={links[i]}
              target="_blank"
              rel="noreferrer noopener"
              className="text-ink-soft underline decoration-line underline-offset-4 transition-colors hover:text-ink"
            >
              {links[i]}
            </a>
          )}
        </span>
      ))}
    </p>
  )
}

/**
 * Footer — the colophon, and the credits done properly.
 *
 * This site takes real, deliberate inspiration from lusion.co, and every
 * freely-licensed typeface and 3D model it uses is named here with a link to
 * its source. Naming the choices is the honest version of "inspired by".
 */
export default function Footer() {
  const year = new Date().getFullYear()

  return (
    <footer className="relative overflow-hidden border-t border-line bg-bg">
      <Marquee speed={32} className="py-6">
        <span className="u-display px-2 text-[7vw] leading-none text-ink/85 sm:text-[4vw]">
          websites, woven by hand.
        </span>
      </Marquee>

      <div className="mx-auto flex max-w-[76rem] flex-col gap-10 border-t border-line px-5 py-10 sm:px-8 lg:flex-row lg:items-end lg:justify-between">
        <div className="flex flex-col gap-3">
          <Logo />
          <span className="text-[0.8rem] text-ink-faint">
            © {year}, woven in the philippines
          </span>
          {CONTACT_READY && (
            <a
              href={`mailto:${CONTACT_EMAIL}`}
              className="text-[0.8rem] text-ink-soft underline decoration-line underline-offset-4 transition-colors hover:text-ink"
            >
              {CONTACT_EMAIL}
            </a>
          )}
        </div>

        <div className="flex flex-col items-start gap-6 lg:items-end">
          <details className="group w-full max-w-[46rem]">
            <summary className="cursor-pointer list-none text-[0.8rem] text-ink-soft transition-colors hover:text-ink [&::-webkit-details-marker]:hidden">
              <span className="group-open:hidden">credits</span>
              <span className="hidden group-open:inline">hide credits</span>
            </summary>

            <div className="mt-5 flex flex-col gap-5">
              <div className="flex flex-col gap-2">
                <span className="text-[0.72rem] text-ink-faint">type and inspiration</span>
                <p className="text-[0.72rem] leading-relaxed text-ink-faint">
                  The continuous WebGL world, the scroll dive and the mono-set
                  metadata are ideas taken openly from{' '}
                  <a
                    href="https://lusion.co"
                    target="_blank"
                    rel="noreferrer noopener"
                    className="text-ink-soft underline decoration-line underline-offset-4 transition-colors hover:text-ink"
                  >
                    lusion.co
                  </a>
                  . General Sans from{' '}
                  <a
                    href="https://www.fontshare.com/fonts/general-sans"
                    target="_blank"
                    rel="noreferrer noopener"
                    className="text-ink-soft underline decoration-line underline-offset-4 transition-colors hover:text-ink"
                  >
                    Fontshare
                  </a>{' '}
                  and{' '}
                  <a
                    href="https://fonts.google.com/specimen/IBM+Plex+Mono"
                    target="_blank"
                    rel="noreferrer noopener"
                    className="text-ink-soft underline decoration-line underline-offset-4 transition-colors hover:text-ink"
                  >
                    IBM Plex Mono
                  </a>{' '}
                  are both freely licensed.
                </p>
              </div>

              <div className="flex flex-col gap-3">
                <span className="text-[0.72rem] text-ink-faint">3d models</span>
                {CREDITS.map((c) => (
                  <div key={c.id} className="flex flex-col gap-1">
                    <span className="text-[0.72rem] text-ink-soft">{c.used}</span>
                    <Notice text={c.attribution} />
                  </div>
                ))}
              </div>

              {CREDITS_PENDING.length > 0 && (
                <div className="flex flex-col gap-2">
                  <span className="text-[0.72rem] text-ink-faint">still owed a credit</span>
                  <p className="text-[0.72rem] leading-relaxed text-ink-faint">
                    These are staged in the experience without their export
                    paperwork. Their source pages are being confirmed and the
                    notices go here as soon as they are.
                  </p>
                  {CREDITS_PENDING.map((p) => (
                    <p key={p.id} className="text-[0.72rem] text-ink-soft">
                      {p.used}
                    </p>
                  ))}
                </div>
              )}
            </div>
          </details>

          <button
            onClick={() => curtainTo(0)}
            className="text-[0.8rem] text-ink-soft transition-colors hover:text-ink"
          >
            back to top ↑
          </button>
        </div>
      </div>

      {/* The plain-spoken version, in the page itself rather than buried in a
          file nobody opens. */}
      <div className="border-t border-line px-5 py-5 sm:px-8">
        <p className="mx-auto max-w-[76rem] text-[0.76rem] leading-relaxed text-ink-faint">
          An independent studio site, not affiliated with or endorsed by Lusion.
          Every shape, shader and word on this page is written from scratch.
        </p>
      </div>
    </footer>
  )
}
