/**
 * Transition capture — proves the entry experience, the woven page transition
 * and the thread rail actually render. verify.mjs only shoots settled scroll
 * positions; the curtain only exists for ~1s during a navigation.
 *
 * Usage: node scripts/transition.mjs [url]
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

await page.goto(URL, { waitUntil: 'domcontentloaded' })
// Catch the loader mid-climb (counter + scrambling verb).
await page.waitForTimeout(1100)
await page.screenshot({ path: `${OUT}/i-loader.png` })

// Let the entry finish and the world settle.
await page.waitForTimeout(12000)

// Fire a navigation and catch the curtain mid-sweep, then fully covered.
// (Under headless SwiftShader the timeline lands ~450ms later than wall-clock
// intuition, so sample late.)
await page.locator('header button', { hasText: 'labs' }).first().click()
await page.waitForTimeout(650)
await page.screenshot({ path: `${OUT}/i-curtain-mid.png` })
await page.waitForTimeout(220)
await page.screenshot({ path: `${OUT}/i-curtain-cover.png` })
// Settled on labs, with the rail drawn on the right edge.
await page.waitForTimeout(2200)
await page.screenshot({ path: `${OUT}/i-after-labs.png` })

const state = await page.evaluate(() => ({
  scrollY: Math.round(window.scrollY),
  loaderGone: !document.querySelector('[data-count]'),
}))

await browser.close()
console.log(JSON.stringify({ errors, state }, null, 2))
