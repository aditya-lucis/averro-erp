import { chromium } from '@playwright/test'
const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1366, height: 900 } })
await page.goto('http://127.0.0.1:3000/login', { waitUntil: 'networkidle' })
await page.fill('input[type="email"]', 'hendra@majujaya.co.id')
await page.fill('input[type="password"]', 'averro123')
await page.click('button[type="submit"]')
await page.waitForURL('http://127.0.0.1:3000/', { timeout: 15000 })
await page.waitForTimeout(800)
const wide = await page.evaluate(() => {
  const out = []
  for (const el of document.querySelectorAll('body *')) {
    const r = el.getBoundingClientRect()
    if (r.right > 1367 || r.left < -1) {
      const cls = String(el.className).slice(0, 90)
      const id = el.id ? `#${el.id}` : ''
      out.push(`${el.tagName}${id}.${cls} → left=${Math.round(r.left)} right=${Math.round(r.right)}`)
    }
  }
  return out.slice(0, 10)
})
console.log(wide.join('\n') || '(none)')
// also find unnamed buttons on journal list
await page.goto('http://127.0.0.1:3000/finance/journal-entries', { waitUntil: 'networkidle' })
await page.waitForTimeout(600)
const unnamed = await page.evaluate(() => {
  return [...document.querySelectorAll('button')]
    .filter((b) => !b.textContent.trim() && !b.getAttribute('aria-label') && !b.hasAttribute('title'))
    .map((b) => `button.${String(b.className).slice(0, 60)} html=${b.outerHTML.slice(0, 120)}`)
})
console.log('--- unnamed buttons ---')
console.log(unnamed.join('\n') || '(none)')
await browser.close()
