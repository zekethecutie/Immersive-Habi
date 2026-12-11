import type { ReactNode } from 'react'
import { RevealLines, RevealUp } from './Reveal'

type Props = {
  kicker: string
  title: string
  intro?: string
  children?: ReactNode
  id?: string
}

/**
 * Shared section anatomy — a hairline, a quiet lowercase kicker, then the
 * display title and an optional lede. Nothing numbered, nothing shouted.
 */
export default function SectionHead({ kicker, title, intro, children, id }: Props) {
  return (
    <header id={id} className="scroll-mt-28">
      <div className="flex items-center gap-4 border-t border-line pt-4">
        <span className="text-[0.8rem] font-medium text-ink-faint">{kicker}</span>
        <span className="h-px flex-1 bg-line" />
      </div>

      <div data-warp>
        <RevealLines className="u-display mt-8 text-section sm:mt-12" stagger={0.07}>
          {title}
        </RevealLines>
      </div>

      {intro && (
        <RevealUp delay={0.12} className="mt-6 max-w-[50ch]">
          <p className="text-lede leading-[1.4] font-medium text-ink-soft text-pretty">{intro}</p>
        </RevealUp>
      )}

      {children}
    </header>
  )
}
