/**
 * Hit-test probe — what actually receives a click on a stair card?
 * Usage: node scripts/debug-hit.mjs
 */
import { chromium } from 'playwright-core'
import { statSync } from 'node:fs'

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
const errs = []
page.on('pageerror', (e) => errs.push(String(e).slice(0, 200)))

await page.goto('http://localhost:5173/', { waitUntil: 'load' })
await page.waitForTimeout(7000)

const geom = await page.evaluate(() => {
  const r = document.getElementById('work').getBoundingClientRect()
  return { absTop: r.top + window.scrollY, range: r.height - window.innerHeight }
})
const want = geom.absTop + geom.range * 0.4
for (let g = 0; g < 90; g++) {
  const y = await page.evaluate(() => window.scrollY)
  if (Math.abs(y - want) < 40) break
  await page.mouse.wheel(0, Math.max(-4000, Math.min(700, want - y)))
  await page.waitForTimeout(80)
}
await page.waitForTimeout(4000)

const info = await page.evaluate(() => {
  const cards = [...document.querySelectorAll('#work button[data-cursor-label="open"]')]
  const el = cards.sort((a, b) => b.getBoundingClientRect().width - a.getBoundingClientRect().width)[0]
  const r = el.getBoundingClientRect()
  const x = Math.round(r.left + r.width / 2)
  const y = Math.round(r.top + r.height / 2)
  const chain = document.elementsFromPoint(x, y).map((n) => {
    const cs = getComputedStyle(n)
    return `${n.tagName}${n.dataset?.cursorLabel ? `[${n.dataset.cursorLabel}]` : ''}.${(n.className || '').toString().slice(0, 30)} pe=${cs.pointerEvents} z=${cs.zIndex}`
  })
  return { x, y, w: Math.round(r.width), chain: chain.slice(0, 6) }
})
console.log(JSON.stringify(info, null, 1))

await page.evaluate(() => {
  window.__clicks = []
  const id = (n) => {
    const r = n.getBoundingClientRect()
    return `${n.tagName}.${(n.className || '').toString().slice(0, 30)} parent=${n.parentElement?.tagName}.${(n.parentElement?.className || '').toString().slice(0, 26)} rect=${Math.round(r.left)},${Math.round(r.top)},${Math.round(r.width)},${Math.round(r.height)} inBtn=${!!n.closest?.('button')}`
  }
  for (const t of ['pointerdown', 'click']) {
    document.addEventListener(t, (e) => window.__clicks.push(`${t} -> ${id(e.target)}`), true)
  }
  const cards = [...document.querySelectorAll('#work button[data-cursor-label="open"]')]
  const el = cards.sort((a, b) => b.getBoundingClientRect().width - a.getBoundingClientRect().width)[0]
  el.addEventListener('click', () => window.__clicks.push('BUBBLED-TO-CARD'))
  const r = el.getBoundingClientRect()
  window.__after = { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) }
})
await page.mouse.click(info.x, info.y)
await page.waitForTimeout(300)
console.log('events:', await page.evaluate(() => window.__clicks))
console.log('rect centre after the pointer moved:', await page.evaluate(() => window.__after))
await page.waitForTimeout(900)
console.log('after mouse click:', await page.evaluate(() => !!document.querySelector('[role="dialog"]')))
await page.screenshot({ path: 'shots/debug-hit.png' })
console.log('errors:', errs.length ? errs : 'none')
await browser.close()
