/**
 * The habi mark — the lanyard knot.
 *
 * Two square links turned 45°, hooked through each other: the top diamond
 * passes OVER the bottom one on the left crossing, and the bottom one returns
 * OVER on the right. That over-under-over rhythm is the whole brand in four
 * strokes — "habi" is weaving, so the mark is a knot that can only exist
 * because two threads agreed to take turns being on top.
 *
 * Drawn as thick mitered strokes on a 48-unit field, one colour, anti-aliased.
 * Everything that shows the mark (logo, favicon, the intro's morph target)
 * reads KNOT_PATHS in order, so there is one source of truth. The intro's
 * pixel stage rasterises the same three strokes through a canvas, so the
 * blocks and the vector are the same drawing at two resolutions.
 */

export const KNOT_VIEWBOX = 48
export const KNOT_STROKE = 7

/**
 * In draw order. The third path is a collinear patch of the second link's
 * upper-right edge, redrawn last so that crossing reads as over while the
 * left crossing stays under — the weave.
 */
export const KNOT_PATHS: string[] = [
  'M 24 18 L 37 31 L 24 44 L 11 31 Z',
  'M 24 4 L 37 17 L 24 30 L 11 17 Z',
  'M 25.5 19.5 L 34.5 28.5',
]

export type MarkBlock = { x: number; y: number }

/**
 * The knot rasterised onto a block grid of `scale` x `scale` blocks — the
 * coarse form the intro's pixels condense toward before the crisp vector
 * takes over. Same strokes, same order, sampled by alpha.
 */
export function rasterizeMark(scale: number): MarkBlock[] {
  const cv = document.createElement('canvas')
  cv.width = scale
  cv.height = scale
  const ctx = cv.getContext('2d', { willReadFrequently: true })
  if (!ctx) return []
  ctx.strokeStyle = '#fff'
  ctx.lineWidth = (KNOT_STROKE / KNOT_VIEWBOX) * scale
  ctx.lineJoin = 'miter'
  ctx.lineCap = 'butt'
  const s = scale / KNOT_VIEWBOX
  ctx.setTransform(s, 0, 0, s, 0, 0)
  for (const d of KNOT_PATHS) ctx.stroke(new Path2D(d))
  const data = ctx.getImageData(0, 0, scale, scale).data
  const out: MarkBlock[] = []
  for (let y = 0; y < scale; y++) {
    for (let x = 0; x < scale; x++) {
      if (data[(y * scale + x) * 4 + 3] > 100) out.push({ x, y })
    }
  }
  return out
}

export const markSpan = (scale: number) => scale
