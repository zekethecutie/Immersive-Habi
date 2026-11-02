/**
 * Intro probe — captures the pixel-built wordmark, the condense-into-mark
 * morph, and the lift, at fixed wall-clock beats.
 *
 * Usage: node scripts/debug-intro.mjs [url]
 */
import { chromium } from 'playwright-core'
import { statSync, mkdirSync } from 'node:fs'

const URL = process.argv[2] || 'http://localhost:5199/'
mkdirSync('shots', { recursive: true })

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
const tier = process.argv[3] || 'cinematic'
await page.addInitScript((t) => localStorage.setItem('habi-quality', t), tier)

const errs = []
page.on('console', (m) => m.type() === 'error' && errs.push(m.text().slice(0, 240)))
page.on('pageerror', (e) => errs.push(`pageerror: ${String(e).slice(0, 240)}`))

const beats = [500, 1200, 2000, 3000, 4000, 5000, 6000, 7200, 8400, 9600, 10800, 12000, 13200]
let last = 0

await page.goto(URL, { waitUntil: 'commit' })

for (const t of beats) {
  await page.waitForTimeout(t - last)
  last = t
  const state = await page.evaluate(() => {
    const loader = document.querySelector('.fixed.inset-0.z-\\[100\\]')
    const blocks = loader ? loader.querySelectorAll('span.absolute') : []
    const counter = loader?.querySelector('[aria-live]')?.textContent ?? ''
    const phase = window.__habiPhase ?? 'n/a'
    return {
      loaderPresent: !!loader,
      blocks: blocks.length,
      counter,
      phase,
      lifted: loader ? loader.style.transform || 'none' : 'gone',
    }
  })
  await page.screenshot({ path: `shots/intro-${t}.png` })
  console.log(`t=${String(t).padStart(4)}ms`, JSON.stringify(state))
}

console.log('errors:', errs.length ? errs.slice(0, 6) : 'none')
await browser.close()
