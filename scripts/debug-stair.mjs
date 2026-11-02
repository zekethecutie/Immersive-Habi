/**
 * Stair probe — is the spiral geometry, spin and card placement actually right?
 *
 * Usage: node scripts/debug-stair.mjs [url]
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

const probe = () => {
  const s = window.__habiStair || {}
  const cards = [...document.querySelectorAll('#work button[data-cursor-label]')].map((el) => {
    const r = el.getBoundingClientRect()
    return {
      t: (el.querySelector('h3') || {}).textContent,
      x: Math.round(r.left + r.width / 2),
      y: Math.round(r.top + r.height / 2),
      w: Math.round(r.width),
      op: Number(getComputedStyle(el).opacity).toFixed(2),
    }
  })
  return {
    y: Math.round(window.scrollY),
    p: Number((s.p ?? -1).toFixed(3)),
    spin: Number((s.spin ?? -1).toFixed(3)),
    lift: Math.round(s.lift ?? -1),
    canvases: document.querySelectorAll('canvas').length,
    theme: Number(((window).__habiStore || {}).theme ?? -1).toFixed(2),
    cards,
  }
}

const browser = await chromium.launch({
  executablePath: CHROME,
  headless: true,
  args: ['--force-color-profile=srgb', '--font-render-hinting=none', '--use-gl=angle'],
})
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })

const errs = []
page.on('console', (m) => m.type() === 'error' && errs.push(m.text().slice(0, 300)))
page.on('pageerror', (e) => errs.push(`pageerror: ${String(e).slice(0, 300)}`))

await page.goto(URL, { waitUntil: 'load' })
await page.waitForTimeout(7000)

const geom = await page.evaluate(() => {
  const el = document.getElementById('work')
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

const climb = async (want) => {
  for (let g = 0; g < 90; g++) {
    const y = await page.evaluate(() => window.scrollY)
    if (Math.abs(y - want) < 40) break
    await page.mouse.wheel(0, Math.max(-4000, Math.min(700, want - y)))
    await page.waitForTimeout(80)
  }
  // Damped spin + SwiftShader: let the stair settle before judging a frame.
  await page.waitForTimeout(3500)
}

if (geom) {
  const QUICK = process.argv[3] === 'quick'
  for (const frac of QUICK ? [0.4] : [0, 0.4, 0.82]) {
    await climb(geom.absTop + geom.range * frac)
    const snap = await page.evaluate(probe)
    console.log(
      `\nfrac ${frac}: p=${snap.p} spin=${snap.spin} lift=${snap.lift} theme=${snap.theme} canvases=${snap.canvases}`,
    )
    for (const c of snap.cards) console.log(`   ${c.t}  x=${c.x} y=${c.y} w=${c.w} op=${c.op}`)
    await page.screenshot({ path: `shots/debug-stair-${Math.round(frac * 100)}.png` })
  }

  // Open a case from the stair and check the modal comes up over everything.
  // Click the widest (front-most) card at its measured centre — a real hit
  // test, so it also proves the copy layer is not swallowing the pointer.
  await climb(geom.absTop + geom.range * 0.4)
  const hit = await page.evaluate(probe)
  const front = hit.cards.filter((c) => c.t).sort((a, b) => b.w - a.w)[0]
  console.log('\nclicking front card:', front)
  console.log(
    'stack at that point:',
    await page.evaluate(
      ([x, y]) =>
        document
          .elementsFromPoint(x, y)
          .slice(0, 5)
          .map((n) => `${n.tagName}.${(n.className || '').toString().slice(0, 34)}${n.dataset?.cursorLabel ? `[${n.dataset.cursorLabel}]` : ''}`),
      [front.x, front.y],
    ),
  )
  await page.mouse.click(front.x, front.y)
  await page.waitForTimeout(1200)
  let modal = await page.evaluate(() => {
    const d = document.querySelector('[role="dialog"]')
    return d ? { via: 'mouse', title: (d.querySelector('h3') || {}).textContent } : null
  })
  if (!modal) {
    // Fall back to a synthetic DOM click to separate handler logic from hit-testing.
    await page.evaluate(() => {
      const cards = [...document.querySelectorAll('#work button[data-cursor-label="open"]')]
      const best = cards.sort((a, b) => b.getBoundingClientRect().width - a.getBoundingClientRect().width)[0]
      best?.click()
    })
    await page.waitForTimeout(900)
    modal = await page.evaluate(() => {
      const d = document.querySelector('[role="dialog"]')
      return d ? { via: 'dom', title: (d.querySelector('h3') || {}).textContent } : null
    })
  }
  console.log('modal:', modal, 'scrollLocked:', await page.evaluate(() => document.body.style.overflow))
  await page.screenshot({ path: 'shots/debug-stair-modal.png' })
}

// Mobile pass — close the desktop page first. Two live WebGL canvases under
// SwiftShader is enough to make the second navigation miss its load event.
await page.close()
const m = await browser.newPage({ viewport: { width: 390, height: 844 } })
await m.goto(URL, { waitUntil: 'domcontentloaded', timeout: 90000 })
await m.waitForTimeout(6000)
const mg = await m.evaluate(() => {
  const el = document.getElementById('work')
  const r = el.getBoundingClientRect()
  return { absTop: r.top + window.scrollY, range: r.height - window.innerHeight }
})
await m.evaluate((y) => window.scrollTo(0, y), mg.absTop + mg.range * 0.2)
await m.waitForTimeout(4500)
console.log('\nmobile:', await m.evaluate(probe))
await m.screenshot({ path: 'shots/debug-stair-mobile.png' })

console.log('\nerrors:', errs.length ? errs : 'none')
await browser.close()
