/**
 * Interaction capture — proves the micro-interaction layer actually renders.
 *
 * verify.mjs only screenshots static scroll positions; the cursor badge and the
 * 3D card tilt only exist while the pointer is over an element. This script
 * parks the pointer on a work card (and on a labs card) and shoots both, plus a
 * mid-scroll frame so the velocity warp on the marquee/headline is visible.
 *
 * Usage: node scripts/interact.mjs [url]
 */
import { chromium } from 'playwright-core'
import { mkdirSync, statSync } from 'node:fs'
import { resolve } from 'node:path'

const URL = process.argv[2] || 'http://localhost:5173/'
const OUT = resolve(process.cwd(), 'shots')
mkdirSync(OUT, { recursive: true })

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

const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
const errors = []
page.on('pageerror', (e) => errors.push(e.message))

await page.goto(URL, { waitUntil: 'networkidle' })
await page.waitForTimeout(13000)

// Park on the first work card: cursor badge ("view") + perspective tilt.
const card = await page.evaluate(() => {
  const el = document.querySelector('[data-cursor-label="view"]')
  if (!el) return null
  const r = el.getBoundingClientRect()
  return { x: r.left + r.width * 0.35, y: r.top + r.height * 0.4 }
})
if (card) {
  // Scroll the card into view first (wheel chunks; Lenis owns the position).
  const target = await page.evaluate(() => {
    const el = document.querySelector('[data-cursor-label="view"]')
    return el ? el.getBoundingClientRect().top + window.scrollY - 200 : 0
  })
  for (let g = 0; g < 40; g++) {
    const y = await page.evaluate(() => window.scrollY)
    if (y >= target - 60) break
    await page.mouse.wheel(0, Math.min(700, target - y))
    await page.waitForTimeout(120)
  }
  await page.waitForTimeout(1200)
  const box = await page.evaluate(() => {
    const el = document.querySelector('[data-cursor-label="view"]')
    const r = el.getBoundingClientRect()
    return { x: r.left + r.width * 0.35, y: r.top + r.height * 0.4 }
  })
  await page.mouse.move(box.x, box.y)
  await page.waitForTimeout(200)
  // Nudge so quickTo tilt + cursor trail are mid-flight, then settle.
  await page.mouse.move(box.x + 60, box.y + 20, { steps: 6 })
  await page.waitForTimeout(700)
  await page.screenshot({ path: `${OUT}/i-card-tilt.png` })
}

// Labs card badge ("open") on the dark band.
const labsTarget = await page.evaluate(() => {
  const el = document.querySelector('#labs [data-cursor-label="open"]')
  return el ? el.getBoundingClientRect().top + window.scrollY - 220 : 0
})
for (let g = 0; g < 40; g++) {
  const y = await page.evaluate(() => window.scrollY)
  if (y >= labsTarget - 60) break
  await page.mouse.wheel(0, Math.min(700, labsTarget - y))
  await page.waitForTimeout(120)
}
await page.waitForTimeout(1200)
const labsBox = await page.evaluate(() => {
  const el = document.querySelector('#labs [data-cursor-label="open"]')
  const r = el.getBoundingClientRect()
  return { x: r.left + r.width * 0.5, y: r.top + r.height * 0.5 }
})
await page.mouse.move(labsBox.x, labsBox.y)
await page.waitForTimeout(600)
await page.screenshot({ path: `${OUT}/i-labs-badge.png` })

// A hard flick mid-page so the velocity warp leans the marquee/headline.
await page.mouse.wheel(0, 2600)
await page.waitForTimeout(140)
await page.screenshot({ path: `${OUT}/i-warp.png` })

await browser.close()
console.log(JSON.stringify({ errors, cardFound: !!card }, null, 2))
