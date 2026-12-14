import { chromium } from '@playwright/test'
const browser = await chromium.launch()
const PAGES = [
  ['dashboard','/'], ['journal-list','/finance/journal-entries'],
  ['journal-form','/finance/journal-entries/new'], ['vendors','/procurement/vendors'],
  ['items','/inventory/items'], ['bi-ask','/bi/ask'], ['admin-users','/admin/users'],
]
for (const w of [1280, 1366, 1440, 1536]) {
  const page = await browser.newPage({ viewport: { width: w, height: 900 } })
  await page.goto('http://127.0.0.1:3000/login', { waitUntil: 'networkidle' })
  await page.fill('input[type="email"]', 'hendra@majujaya.co.id')
  await page.fill('input[type="password"]', 'averro123')
  await page.click('button[type="submit"]')
  await page.waitForURL('http://127.0.0.1:3000/', { timeout: 15000 })
  const results = []
  for (const [name, path] of PAGES) {
    await page.goto('http://127.0.0.1:3000' + path, { waitUntil: 'networkidle' }).catch(() => {})
    await page.waitForTimeout(400)
    const m = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }))
    results.push(`${name}: ${m.sw > m.cw + 1 ? 'OVERFLOW ' + m.sw : 'ok'}`)
  }
  console.log(`— ${w}px —  ${results.join(' | ')}`)
  await page.close()
}
await browser.close()
