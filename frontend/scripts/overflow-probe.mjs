import { chromium } from '@playwright/test'
const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 390, height: 844 } })
await page.goto('http://127.0.0.1:3000/login', { waitUntil: 'networkidle' })
await page.fill('input[type="email"]', 'hendra@majujaya.co.id')
await page.fill('input[type="password"]', 'averro123')
await page.click('button[type="submit"]')
await page.waitForURL('http://127.0.0.1:3000/', { timeout: 15000 })
await page.waitForTimeout(800)
const wide = await page.evaluate(() => {
  const out = []
  for (const el of document.querySelectorAll('*')) {
    const r = el.getBoundingClientRect()
    if (r.right > 391 || r.width > 391) {
      const cls = String(el.className).slice(0, 70)
      out.push(`${el.tagName}.${cls} → right=${Math.round(r.right)} w=${Math.round(r.width)}`)
    }
  }
  return out.slice(0, 12)
})
console.log(wide.join('\n'))
await browser.close()
