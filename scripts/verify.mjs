/**
 * Headless verification harness.
 *
 * The in-app preview browser runs the page in a hidden tab, where
 * requestAnimationFrame is suspended — so GSAP and the canvas thread field can
 * never advance there. Real headless Chrome treats the page as visible, which
 * makes it the only honest way to check that the motion actually runs.
 *
 * Usage: node scripts/verify.mjs [url]
 */
import { chromium } from 'playwright-core'
import { mkdirSync, statSync } from 'node:fs'
import { resolve } from 'node:path'

// NOTE: use `localhost`, not 127.0.0.1 — Vite binds the IPv6 loopback ([::1])
// on this machine, so a hardcoded IPv4 address gets connection-refused.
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

const errors = []
const report = {}

async function probe(page, label) {
  const r = await page.evaluate(() => {
    const c = document.querySelector('canvas')
    let nz = 0
    let maxA = 0
    let canvasKind = 'none'
    if (c) {
      canvasKind = `${c.width}x${c.height}`
      const ctx2d = c.getContext('2d')
      // A WebGL canvas returns null for '2d' — pixel probe only works on 2D.
      if (ctx2d) {
        const d = ctx2d.getImageData(0, 0, c.width, c.height).data
        for (let i = 3; i < d.length; i += 4) {
          if (d[i] > 0) nz++
          if (d[i] > maxA) maxA = d[i]
        }
        canvasKind += ' (2d)'
      } else {
        canvasKind += ' (webgl)'
      }
    }
    const line = document.querySelector('h1 [data-line]')
    const t = line ? getComputedStyle(line).transform : 'none'
    return {
      canvasKind,
      canvasPaintedPx: nz,
      canvasMaxAlpha: maxA,
      headlineTransform: t,
      loaderGone: !document.querySelector('[data-count]'),
      scrollY: window.scrollY,
    }
  })
  report[label] = r
  return r
}

// ---- Desktop ----
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(`[console] ${m.text()}`)
})
page.on('pageerror', (e) => errors.push(`[pageerror] ${e.message}`))

await page.goto(URL, { waitUntil: 'networkidle' })
// Headless Chrome renders WebGL in software (SwiftShader), so shader compile
// for the physical material + light-former env is ~10x slower than a real GPU.
// Wait long enough that the loader AND the hero reveal have fully settled.
await page.waitForTimeout(13000)
report.desktop = await probe(page, 'desktop-top')
await page.screenshot({ path: `${OUT}/desktop-top.png` })

// Scroll to exercise ScrollTrigger reveals and the thread parallax.
await page.mouse.wheel(0, 1400)
await page.waitForTimeout(1600)
await page.screenshot({ path: `${OUT}/desktop-scrolled.png` })
report.desktopScrolled = await probe(page, 'desktop-scrolled')

// Capture each section once its reveals have run.
// Lenis owns the scroll position, so scrollIntoView gets fought back — drive
// real wheel events in chunks until the section top reaches the viewport.
for (const id of ['work', 'labs', 'play', 'space', 'services', 'process', 'collective', 'contact']) {
  const target = await page.evaluate((sel) => {
    const el = document.getElementById(sel)
    return el ? el.getBoundingClientRect().top + window.scrollY : 0
  }, id)
  for (let guard = 0; guard < 40; guard++) {
    const y = await page.evaluate(() => window.scrollY)
    if (y >= target - 80) break
    await page.mouse.wheel(0, Math.min(700, target - y))
    await page.waitForTimeout(120)
  }
  // The jelly (play) and water (collective) shaders only compile the first time
  // their objects become visible — SwiftShader needs a beat for that. The black
  // hole's fullscreen shader is far heavier, so it gets the longest settle.
  const settle = id === 'space' ? 9000 : id === 'play' || id === 'collective' ? 5000 : 1800
  await page.waitForTimeout(settle)
  await page.screenshot({ path: `${OUT}/section-${id}.png` })

  // The dive is a 420svh scroll: grab the approach and the fall separately.
  if (id === 'space') {
    await page.mouse.wheel(0, 1500)
    await page.waitForTimeout(2600)
    await page.screenshot({ path: `${OUT}/section-space-mid.png` })
    await page.mouse.wheel(0, 1600)
    await page.waitForTimeout(2600)
    await page.screenshot({ path: `${OUT}/section-space-deep.png` })
  }

  // The showcase's reserved slot sits below the project rows.
  if (id === 'work') {
    await page.mouse.wheel(0, 1700)
    await page.waitForTimeout(1500)
    await page.screenshot({ path: `${OUT}/section-work-slot.png` })
  }

  // The pinned process section needs a second frame deep inside the pin, where
  // the copy has stepped and the knot has changed material.
  if (id === 'process') {
    await page.mouse.wheel(0, 900)
    await page.waitForTimeout(1400)
    await page.screenshot({ path: `${OUT}/section-process-mid.png` })
  }

  // Water keeps rising through contact — grab a second frame at the very bottom.
  if (id === 'contact') {
    await page.mouse.wheel(0, 900)
    await page.waitForTimeout(1600)
    await page.screenshot({ path: `${OUT}/section-contact-water.png` })
  }
}

await page.close()

// ---- Mobile ----
const mob = await browser.newPage({
  viewport: { width: 390, height: 844 },
  isMobile: true,
  hasTouch: true,
})
mob.on('pageerror', (e) => errors.push(`[mobile pageerror] ${e.message}`))
await mob.goto(URL, { waitUntil: 'networkidle' })
await mob.waitForTimeout(13000)
await mob.screenshot({ path: `${OUT}/mobile-top.png` })
report.mobile = await probe(mob, 'mobile-top')
await mob.close()

await browser.close()

console.log(JSON.stringify({ errors, report }, null, 2))
