/**
 * Wardrobe probe — are the real product models on their pedestals?
 *
 * The bags are ~17 MB, so this gives the room a long time to fetch and decode
 * before judging anything. SwiftShader also renders a full PBR scene at a
 * crawl, which means a black frame here can just mean "not yet".
 *
 * Usage: node scripts/debug-wardrobe.mjs [url]
 */
import { chromium } from 'playwright-core'
import { statSync } from 'node:fs'

const URL = process.argv[2] || 'http://localhost:5199/'

const CHROME = [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
].find((p) => {
  try {
    return !!statSync(p)
  } catch {
    return false
  }
})

const browser = await chromium.launch({
  executablePath: CHROME,
  headless: true,
  args: ['--force-color-profile=srgb', '--font-render-hinting=none'],
})

const errs = []
const watch = (page) => {
  page.on('console', (m) => m.type() === 'error' && errs.push(m.text().slice(0, 300)))
  page.on('pageerror', (e) => errs.push(`pageerror: ${String(e).slice(0, 300)}`))
}

/** Wheel toward an absolute scroll target until Lenis settles there. */
async function scrollTo(page, target) {
  for (let g = 0; g < 90; g++) {
    const y = await page.evaluate(() => window.scrollY)
    if (Math.abs(y - target) < 60) return y
    await page.mouse.wheel(0, Math.max(-3000, Math.min(620, target - y)))
    await page.waitForTimeout(90)
  }
  return page.evaluate(() => window.scrollY)
}

/** Fraction of lit (non-background) pixels in the viewport — proves a render. */
async function litRatio(page) {
  const buf = await page.screenshot({ type: 'jpeg', quality: 40 })
  const b64 = buf.toString('base64')
  return page.evaluate(async (data) => {
    const img = new Image()
    img.src = `data:image/jpeg;base64,${data}`
    await img.decode()
    const c = document.createElement('canvas')
    c.width = 160
    c.height = 100
    const ctx = c.getContext('2d')
    ctx.drawImage(img, 0, 0, 160, 100)
    const d = ctx.getImageData(0, 0, 160, 100).data
    let lit = 0
    for (let i = 0; i < d.length; i += 4) {
      if (d[i] > 26 || d[i + 1] > 26 || d[i + 2] > 34) lit++
    }
    return Number((lit / (160 * 100)).toFixed(3))
  }, b64)
}

const geomOf = async (page, id) =>
  page.evaluate((sel) => {
    const el = document.getElementById(sel)
    if (!el) return null
    const r = el.getBoundingClientRect()
    return {
      absTop: Math.round(r.top + window.scrollY),
      height: Math.round(r.height),
      range: Math.round(r.height - window.innerHeight),
    }
  }, id)

// ---- desktop -------------------------------------------------------------
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
watch(page)
await page.goto(URL, { waitUntil: 'load', timeout: 60000 })
await page.waitForTimeout(7000)

const g = await geomOf(page, 'wardrobe')
console.log('geometry:', g)

if (g) {
  for (const frac of [0.18, 0.42]) {
    await scrollTo(page, g.absTop + g.range * frac)
    await page.waitForTimeout(9000)
    const snap = await page.evaluate(() => ({
      y: Math.round(window.scrollY),
      p: Number(((window).__habiWard || {}).p ?? -1).toFixed(3),
      spread: Number(((window).__habiWard || {}).spread ?? -1).toFixed(2),
      canvases: document.querySelectorAll('canvas').length,
    }))
    console.log(`desktop frac ${frac}:`, snap, 'lit', await litRatio(page))
    await page.screenshot({ path: `shots/ward-${Math.round(frac * 100)}.png` })
  }

  // Hover the middle pedestal and confirm the store reacts.
  await page.mouse.move(780, 440)
  await page.waitForTimeout(2500)
  const hov = await page.evaluate(() => ({
    hover: (window).__habiWard?.hover ?? -1,
    cursor: document.body.style.cursor || '(none)',
  }))
  console.log('hover centre:', hov)
  await page.screenshot({ path: 'shots/ward-hover.png' })
}

await page.close()

// ---- mobile --------------------------------------------------------------
const m = await browser.newPage({
  viewport: { width: 390, height: 844 },
  isMobile: true,
  hasTouch: true,
  deviceScaleFactor: 2,
})
watch(m)
await m.goto(URL, { waitUntil: 'load', timeout: 60000 })
await m.waitForTimeout(7000)

const gm = await geomOf(m, 'wardrobe')
console.log('mobile geometry:', gm)
if (gm) {
  await scrollTo(m, gm.absTop + gm.range * 0.3)
  await m.waitForTimeout(15000)
  const snap = await m.evaluate(() => ({
    y: Math.round(window.scrollY),
    p: Number(((window).__habiWard || {}).p ?? -1).toFixed(3),
    spread: Number(((window).__habiWard || {}).spread ?? -1).toFixed(2),
    canvases: document.querySelectorAll('canvas').length,
    overflowX: document.documentElement.scrollWidth > window.innerWidth,
  }))
  console.log('mobile:', snap, 'lit', await litRatio(m))
  await m.screenshot({ path: 'shots/ward-mobile.png' })
}

console.log('errors:', errs.length ? errs : 'none')
await browser.close()
