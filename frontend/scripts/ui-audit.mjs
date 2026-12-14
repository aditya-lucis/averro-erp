/**
 * UI/UX responsiveness audit — captures real rendered pages at desktop /
 * tablet / mobile widths + dark mode, for visual inspection.
 * Run: node scripts/ui-audit.mjs (expects dev server on :3000)
 */
import { chromium } from '@playwright/test'
import { mkdirSync } from 'node:fs'

const BASE = 'http://127.0.0.1:3000'
const OUT = '/tmp/ui-audit'
mkdirSync(OUT, { recursive: true })

const VIEWPORTS = {
  desktop: { width: 1366, height: 900 },
  tablet: { width: 768, height: 1024 },
  mobile: { width: 390, height: 844 },
}

const PAGES = [
  { name: 'dashboard', path: '/' },
  { name: 'journal-list', path: '/finance/journal-entries' },
  { name: 'journal-form', path: '/finance/journal-entries/new' },
  { name: 'vendors', path: '/procurement/vendors' },
  { name: 'items', path: '/inventory/items' },
  { name: 'bi-ask', path: '/bi/ask' },
  { name: 'admin-users', path: '/admin/users' },
]

const browser = await chromium.launch()
async function login(page) {
  await page.goto(`${BASE}/login`, { waitUntil: 'networkidle' })
  await page.fill('input[type="email"]', 'hendra@majujaya.co.id')
  await page.fill('input[type="password"]', 'averro123')
  await page.click('button[type="submit"]')
  await page.waitForURL(`${BASE}/`, { timeout: 15000 }).catch(() => {})
}

try {
  for (const [vpName, viewport] of Object.entries(VIEWPORTS)) {
    const ctx = await browser.newContext({ viewport, locale: 'id-ID' })
    const page = await ctx.newPage()
    await login(page)
    for (const p of PAGES) {
      await page.goto(`${BASE}${p.path}`, { waitUntil: 'networkidle' }).catch(() => {})
      await page.waitForTimeout(700)
      await page.screenshot({ path: `${OUT}/${p.name}-${vpName}.png`, fullPage: false })
    }
    await ctx.close()
  }

  // login page (no auth) at mobile
  const ctx0 = await browser.newContext({ viewport: VIEWPORTS.mobile })
  const p0 = await ctx0.newPage()
  await p0.goto(`${BASE}/login`, { waitUntil: 'networkidle' })
  await p0.screenshot({ path: `${OUT}/login-mobile.png` })
  await ctx0.close()

  // dark mode (desktop) on list + form
  const ctxD = await browser.newContext({ viewport: VIEWPORTS.desktop })
  const pd = await ctxD.newPage()
  await login(pd)
  await pd.evaluate(() => {
    localStorage.setItem('averro.theme', 'dark')
    document.documentElement.classList.add('dark')
  })
  for (const [name, path] of [['journal-list', '/finance/journal-entries'], ['journal-form', '/finance/journal-entries/new']]) {
    await pd.goto(`${BASE}${path}`, { waitUntil: 'networkidle' }).catch(() => {})
    await pd.waitForTimeout(600)
    await pd.screenshot({ path: `${OUT}/${name}-dark.png` })
  }
  await ctxD.close()

  // horizontal-overflow probe at mobile
  const ctxX = await browser.newContext({ viewport: VIEWPORTS.mobile })
  const px = await ctxX.newPage()
  await login(px)
  console.log('— overflow probe mobile (scrollWidth vs clientWidth) —')
  for (const p of PAGES) {
    await px.goto(`${BASE}${p.path}`, { waitUntil: 'networkidle' }).catch(() => {})
    await px.waitForTimeout(400)
    const m = await px.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }))
    console.log(`${p.name}: ${m.sw}px / ${m.cw}px ${m.sw > m.cw + 1 ? '!! OVERFLOW' : 'ok'}`)
  }
  await ctxX.close()
} finally {
  await browser.close()
}
console.log('done -> screenshots in /tmp/ui-audit')
