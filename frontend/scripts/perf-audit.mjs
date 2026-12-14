import { chromium } from '@playwright/test'
const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1366, height: 900 } })
const requests = []
page.on('request', (r) => { if (r.url().includes('://127.0.0.1:3000/api') || r.url().includes('/api/')) requests.push(r.url().replace('http://127.0.0.1:3000', '')) })
await page.goto('http://127.0.0.1:3000/login', { waitUntil: 'networkidle' })
await page.fill('input[type="email"]', 'hendra@majujaya.co.id')
await page.fill('input[type="password"]', 'averro123')
await page.click('button[type="submit"]')
await page.waitForURL('http://127.0.0.1:3000/', { timeout: 15000 })
await page.waitForTimeout(1500)
for (const [name, path] of [['journal-list','/finance/journal-entries'], ['items','/inventory/items'], ['dashboard-again','/']]) {
  requests.length = 0
  await page.goto('http://127.0.0.1:3000' + path, { waitUntil: 'networkidle' }).catch(() => {})
  await page.waitForTimeout(1200)
  const counts = {}
  for (const r of requests) counts[r] = (counts[r] ?? 0) + 1
  const dups = Object.entries(counts).filter(([, n]) => n > 1)
  console.log(`${name}: ${requests.length} API calls, duplikat: ${dups.length === 0 ? 'TIDAK ADA' : JSON.stringify(dups)}`)
}
// back-navigation cache check: revisiting journal list should reuse cache (staleTime 30s)
requests.length = 0
await page.goto('http://127.0.0.1:3000/finance/journal-entries', { waitUntil: 'networkidle' }).catch(() => {})
await page.waitForTimeout(800)
console.log(`revisit journal-list dalam 30s: ${requests.length} API call (cache hit bila 0/rendah)`)
await browser.close()
