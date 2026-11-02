import { KNOT_PATHS, KNOT_STROKE, KNOT_VIEWBOX } from '../lib/mark'

type Props = {
  className?: string
  /** Wordmark colour, e.g. on dark sections. */
  tone?: 'ink' | 'paper'
  /**
   * Show the knot before the word. Off by default: the wordmark alone is the
   * logo, the way "lusion" is. The knot exists for square slots — favicon,
   * loader, avatar — and for the moments the brand needs an object, not a name.
   */
  mark?: boolean
}

/**
 * The lanyard knot, as SVG. See lib/mark.ts for what it is and why.
 * Sized in `em` so it always matches the wordmark next to it. Anti-aliased on
 * purpose: this is the finished brand object, not a pixel study.
 */
export function KnotMark({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox={`0 0 ${KNOT_VIEWBOX} ${KNOT_VIEWBOX}`}
      aria-hidden
      className={`shrink-0 ${className}`}
      fill="none"
    >
      {KNOT_PATHS.map((d, i) => (
        <path
          key={i}
          d={d}
          stroke="currentColor"
          strokeWidth={KNOT_STROKE}
          strokeLinejoin="miter"
          strokeLinecap="butt"
        />
      ))}
    </svg>
  )
}

/**
 * habi — the wordmark.
 *
 * One colour, one weight. Lowercase, set in the display grotesque with tight
 * tracking so it reads as a solid object rather than styled text. The mark,
 * when shown, is the knot the name is tied into.
 */
export default function Logo({ className = '', tone = 'ink', mark = false }: Props) {
  return (
    <span className={`flex items-center gap-[0.42em] ${className}`}>
      {mark && (
        <KnotMark
          className={tone === 'ink' ? 'h-[1.05em] w-[1.05em] text-ink' : 'h-[1.05em] w-[1.05em] text-white'}
        />
      )}
      <span className={`u-logo leading-none ${tone === 'ink' ? 'text-ink' : 'text-white'}`}>
        habi
      </span>
    </span>
  )
}
