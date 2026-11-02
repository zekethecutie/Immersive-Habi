/**
 * One-off: capture the Work showcase's reserved-slot row.
 * Lenis owns scroll, so we drive real wheel chunks until the slot anchor is
 * centred in the viewport, then shoot.
 */
import { chromium } from 'playwright-core'
import { statSync } from 'node:fs'
import { resolve } from 'node:path'

const URL = process.argv[2] || 'http://localhost:5173/'
const OUT = resolve(process.cwd(), 'shots')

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

const browser = await chromium.launch({ executablePath: CHROME, headless: true })
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
const errors = []
page.on('pageerror', (e) => errors.push(e.message))

await page.goto(URL, { waitUntil: 'networkidle' })
await page.waitForTimeout(13000)

for (let guard = 0; guard < 60; guard++) {
  const top = await page.evaluate(() => {
    const el = document.querySelector('[data-cursor-label="claim"]')
    return el ? el.getBoundingClientRect().top : 99999
  })
  if (top < 300) break
  await page.mouse.wheel(0, Math.min(600, top - 250))
  await page.waitForTimeout(120)
}
await page.waitForTimeout(1600)
await page.screenshot({ path: `${OUT}/section-work-slot.png` })

console.log(JSON.stringify({ errors }))
await browser.close()
