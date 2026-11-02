import type { ReactNode } from 'react'
import { RevealLines, RevealUp } from './Reveal'

type Props = {
  index: string
  kicker: string
  title: string
  intro?: string
  children?: ReactNode
  id?: string
}

/**
 * Shared section anatomy, v2 — quiet and premium.
 * A small index + kicker on one hairline, then a lowercase display title and
 * an optional lede. No label grids, no uppercase shouting.
 */
export default function SectionHead({ index, kicker, title, intro, children, id }: Props) {
  return (
    <header id={id} className="scroll-mt-28">
      <div className="flex items-center gap-4 border-t border-line pt-4">
        <span className="text-[0.78rem] font-semibold text-iris tabular-nums">{index}</span>
        <span className="h-px flex-1 bg-line" />
        <span className="text-[0.78rem] font-medium tracking-[0.1em] text-ink-faint uppercase">
          {kicker}
        </span>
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
