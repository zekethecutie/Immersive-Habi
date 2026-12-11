/**
 * One-off: capture the closing sections (contact + footer, credits open).
 * Lenis owns scroll, so we drive real wheel chunks until the target is in view.
 */
import { chromium } from 'playwright-core'
import { statSync, mkdirSync } from 'node:fs'
import { resolve } from 'node:path'

const URL = process.argv[2] || 'http://localhost:5199/'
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

const browser = await chromium.launch({ executablePath: CHROME, headless: true })
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))

await page.goto(URL, { waitUntil: 'domcontentloaded' })

// Get past the intro: pick the cheapest tier so headless SwiftShader copes.
const lite = page.getByRole('button', { name: 'lite', exact: true })
try {
  await lite.waitFor({ state: 'visible', timeout: 40000 })
  await lite.click()
} catch {
  errors.push('lite button never appeared')
}
await page.waitForTimeout(9000)

async function scrollTo(sel) {
  for (let guard = 0; guard < 120; guard++) {
    const top = await page.evaluate((s) => {
      const el = document.querySelector(s)
      return el ? el.getBoundingClientRect().top : 99999
    }, sel)
    if (top < 260) break
    await page.mouse.wheel(0, Math.min(700, Math.max(120, top - 200)))
    await page.waitForTimeout(110)
  }
  await page.waitForTimeout(1400)
}

await scrollTo('#contact')
await page.screenshot({ path: `${OUT}/r1-contact.png` })

await scrollTo('footer')
await page.screenshot({ path: `${OUT}/r1-footer.png` })

const summary = page.locator('footer details summary')
await summary.scrollIntoViewIfNeeded()
await summary.click()
await page.waitForTimeout(600)
await page.screenshot({ path: `${OUT}/r1-footer-credits.png`, fullPage: false })

// Pull the rendered credit text so we can read it without squinting at a PNG.
const creditText = await page.evaluate(() => {
  const d = document.querySelector('footer details')
  return d ? d.innerText : '(no credits block)'
})
const contactText = await page.evaluate(() => {
  const c = document.querySelector('#contact')
  return c ? c.innerText : '(no contact section)'
})

console.log(JSON.stringify({ errors, contactText, creditText }, null, 2))
await browser.close()
