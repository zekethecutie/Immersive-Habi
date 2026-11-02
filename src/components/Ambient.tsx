import { useEffect, useRef } from 'react'
import { gsap } from 'gsap'
import { scrollStore } from '../lib/scrollStore'

/**
 * Ambient — atmosphere floating ABOVE the WebGL world, below the content.
 *
 * The scene paints its own field; these neutral light leaks and the grain sit
 * one layer over it like light across a lens, deepening as the descent bands
 * arrive. Monochrome on purpose: colour is spent nowhere, so it means
 * something if it ever appears.
 */
export default function Ambient() {
  const light = useRef<HTMLDivElement>(null)
  const dark = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const tick = () => {
      const t = scrollStore.theme
      if (light.current) light.current.style.opacity = String(1 - t)
      if (dark.current) dark.current.style.opacity = String(t)
    }
    gsap.ticker.add(tick)
    return () => gsap.ticker.remove(tick)
  }, [])

  return (
    <>
      {/* Open-room light */}
      <div ref={light} className="pointer-events-none fixed inset-0 -z-[5] overflow-hidden">
        <div
          className="u-glow absolute -top-[18%] -left-[12%] h-[62vw] w-[62vw] opacity-[0.05]"
          style={{
            background: 'radial-gradient(circle at 40% 40%, #f0f1fa 0%, transparent 62%)',
            animation: 'habi-drift-a 26s ease-in-out infinite alternate',
          }}
        />
        <div
          className="u-glow absolute -bottom-[22%] left-[18%] h-[58vw] w-[58vw] opacity-[0.04]"
          style={{
            background: 'radial-gradient(circle at 50% 50%, #f0f1fa 0%, transparent 60%)',
            animation: 'habi-drift-c 38s ease-in-out infinite alternate',
          }}
        />
      </div>

      {/* Deeper light, revealed with the descent */}
      <div ref={dark} className="pointer-events-none fixed inset-0 -z-[5] overflow-hidden opacity-0">
        <div
          className="u-glow absolute -top-[10%] left-[6%] h-[46vw] w-[46vw] opacity-[0.06]"
          style={{ background: 'radial-gradient(circle, #f0f1fa 0%, transparent 62%)' }}
        />
        <div
          className="u-glow absolute -bottom-[14%] right-[2%] h-[42vw] w-[42vw] opacity-[0.05]"
          style={{ background: 'radial-gradient(circle, #f0f1fa 0%, transparent 60%)' }}
        />
      </div>

      {/* Fine grain for tactility */}
      <div className="u-grain pointer-events-none fixed inset-0 -z-[5]" />

      <style>{`
        @keyframes habi-drift-a {
          from { transform: translate3d(0,0,0) scale(1); }
          to   { transform: translate3d(6vw,5vh,0) scale(1.12); }
        }
        @keyframes habi-drift-c {
          from { transform: translate3d(0,0,0) scale(0.96); }
          to   { transform: translate3d(5vw,-6vh,0) scale(1.1); }
        }
      `}</style>
    </>
  )
}
