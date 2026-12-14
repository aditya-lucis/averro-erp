import { chromium } from '@playwright/test'
const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1366, height: 900 } })
const requests = []
page.on('request', (r) => { const u = r.url(); if (u.includes('/api/') || u.includes('json')) requests.push(u.replace('http://127.0.0.1:3000', '')) })
await page.goto('http://127.0.0.1:3000/login', { waitUntil: 'networkidle' })
await page.fill('input[type="email"]', 'hendra@majujaya.co.id')
await page.fill('input[type="password"]', 'averro123')
await page.click('button[type="submit"]')
await page.waitForURL('http://127.0.0.1:3000/', { timeout: 15000 })
await page.waitForTimeout(1500)
console.log('URL terkandung "/api/" atau json di dashboard:')
requests.forEach((r) => console.log(' ', r))
await browser.close()
