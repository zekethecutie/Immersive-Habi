import { useEffect, useRef } from 'react'
import { curtainTo, registerCurtain } from '../lib/curtain'

const STRIPS = 12

/**
 * The curtain itself — twelve ink threads spanning the viewport, each carrying
 * a hairline iris leading edge so the wipe reads as woven rather than wiped.
 * Idle it is invisible (strips at scaleY 0) and never intercepts the pointer.
 *
 * It also owns global anchor interception: any in-page `#link` click anywhere
 * in the document becomes a curtain transition instead of a bare jump.
 */
export default function ThreadCurtain() {
  const wrap = useRef<HTMLDivElement>(null)
  const mark = useRef<HTMLDivElement>(null)

  useEffect(() => {
    registerCurtain(wrap.current, mark.current)

    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      const a = (e.target as HTMLElement).closest?.('a[href^="#"]')
      if (!a) return
      const href = a.getAttribute('href') || ''
      if (href.length < 2) return
      e.preventDefault()
      curtainTo(href)
    }
    document.addEventListener('click', onClick)

    return () => {
      document.removeEventListener('click', onClick)
      registerCurtain(null, null)
    }
  }, [])

  return (
    <div ref={wrap} className="pointer-events-none fixed inset-0 z-[95] flex" aria-hidden>
      {Array.from({ length: STRIPS }).map((_, i) => (
        <div
          key={i}
          data-strip
          className="relative h-full flex-1 bg-surface"
          style={{ transform: 'scaleY(0)' }}
        >
          <span className="absolute inset-x-0 bottom-0 h-[2px] bg-thread/70" />
        </div>
      ))}
      <div
        ref={mark}
        className="absolute inset-0 flex items-center justify-center opacity-0"
      >
        <span className="u-logo text-[2rem] text-ink">habi</span>
      </div>
    </div>
  )
}
