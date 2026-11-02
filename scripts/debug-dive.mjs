/**
 * Dive probe — does the scroll driver actually feed the shader?
 *
 * Usage: node scripts/debug-dive.mjs [url]
 */
import { chromium } from 'playwright-core'
import { statSync } from 'node:fs'

const URL = process.argv[2] || 'http://localhost:5173/'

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
// Pin the tier so headless auto-tuning (SwiftShader is always "slow") cannot
// switch post-processing off mid-probe.
await page.addInitScript(() => localStorage.setItem('habi-quality', 'cinematic'))

const errs = []
page.on('console', (m) => m.type() === 'error' && errs.push(m.text().slice(0, 300)))
page.on('pageerror', (e) => errs.push(`pageerror: ${String(e).slice(0, 300)}`))

await page.goto(URL, { waitUntil: 'load' })
await page.waitForTimeout(6000)

const geom = await page.evaluate(() => {
  const el = document.getElementById('space')
  if (!el) return null
  const r = el.getBoundingClientRect()
  return {
    absTop: r.top + window.scrollY,
    height: r.height,
    docHeight: document.documentElement.scrollHeight,
    range: r.height - window.innerHeight,
  }
})
console.log('geometry:', geom)

if (geom) {
  for (const frac of [0.04, 0.18, 0.32, 0.45, 0.58, 0.7, 0.84, 0.96]) {
    const want = geom.absTop + geom.range * frac
    for (let g = 0; g < 60; g++) {
      const y = await page.evaluate(() => window.scrollY)
      if (Math.abs(y - want) < 60) break
      await page.mouse.wheel(0, Math.max(-4000, Math.min(700, want - y)))
      await page.waitForTimeout(90)
    }
    // SwiftShader renders a fullscreen fbm shader at well under 1 fps; give it
    // room to actually produce a frame before judging what it looks like.
    await page.waitForTimeout(6000)
    const snap = await page.evaluate(() => ({
      y: Math.round(window.scrollY),
      fall: Number(((window).__habiDive || {}).fall ?? -1).toFixed(3),
      warp: Number(((window).__habiDive || {}).warp ?? -1).toFixed(2),
      aber: Number(((window).__habiDive || {}).aber ?? -1).toFixed(2),
      flash: Number(((window).__habiDive || {}).flash ?? -1).toFixed(2),
      canvases: document.querySelectorAll('canvas').length,
    }))
    console.log(`frac ${frac}:`, snap)
    await page.screenshot({ path: `shots/dive-${Math.round(frac * 100)}.png` })
  }
}

console.log('errors:', errs.length ? errs : 'none')
await browser.close()
