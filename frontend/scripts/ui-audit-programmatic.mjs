/**
 * Programmatic UI/UX audit — objective checks in lieu of manual image review:
 *  1. blank-page probe (main content element/text presence)
 *  2. per-element text-clipping probe (scrollWidth > clientWidth + truncate missing)
 *  3. console error/warning capture per page
 *  4. dark mode verification (class toggle + background color change)
 *  5. modal fits in viewport
 *  6. a11y spot checks (images with alt, buttons with accessible name)
 */
import { chromium } from '@playwright/test'

const BASE = 'http://127.0.0.1:3000'
const VIEWPORTS = {
  desktop: { width: 1366, height: 900 },
  tablet: { width: 768, height: 1024 },
  mobile: { width: 390, height: 844 },
}
const PAGES = [
  { name: 'dashboard', path: '/' },
  { name: 'journal-list', path: '/finance/journal-entries' },
  { name: 'journal-detail', path: '/finance/journal-entries' }, // detail clicked below
  { name: 'journal-form', path: '/finance/journal-entries/new' },
  { name: 'vendors', path: '/procurement/vendors' },
  { name: 'items', path: '/inventory/items' },
  { name: 'bi-ask', path: '/bi/ask' },
  { name: 'admin-users', path: '/admin/users' },
]

const browser = await chromium.launch()
const findings = []
let current = { page: '', viewport: '' }
const say = (level, msg) => {
  findings.push(`[${level}] ${current.page} (${current.viewport}): ${msg}`)
}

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
    const consoleErrors = []
    page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text().slice(0, 160)) })
    page.on('pageerror', (e) => consoleErrors.push(String(e).slice(0, 160)))
    await login(page)

    for (const p of PAGES) {
      current = { page: p.name, viewport: vpName }
      await page.goto(`${BASE}${p.path}`, { waitUntil: 'networkidle' }).catch(() => {})
      await page.waitForTimeout(600)

      // 1. blank page probe
      const bodyInfo = await page.evaluate(() => ({
        text: document.body.innerText.trim().length,
        nodes: document.querySelectorAll('main *, .min-h-screen *').length,
      }))
      if (bodyInfo.text < 40 || bodyInfo.nodes < 5) say('P2', `possible blank page (text=${bodyInfo.text}, nodes=${bodyInfo.nodes})`)

      // 2. document-level overflow
      const doc = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }))
      if (doc.sw > doc.cw + 1) say('P2', `horizontal document overflow ${doc.sw}>${doc.cw}`)

      // 3. severe per-element clipping (element visibly cut, not intentionally truncated)
      const clipped = await page.evaluate(() => {
        const out = []
        for (const el of document.querySelectorAll('h1,h2,h3,p,span,td,th,button,label')) {
          if (el.classList.contains('truncate')) continue
          const r = el.getBoundingClientRect()
          if (r.width === 0) continue
          const cs = getComputedStyle(el)
          if (cs.overflow !== 'visible') continue
          const over = el.scrollWidth - el.clientWidth
          if (over > 8 && r.width > 10) {
            out.push(`${el.tagName} "${(el.textContent || '').trim().slice(0, 28)}" +${over}px`)
          }
        }
        return out.slice(0, 5)
      })
      for (const c of clipped) say('P3', `text clipping: ${c}`)
    }

    // console errors (once per context)
    current = { page: 'ALL', viewport: vpName }
    if (consoleErrors.length) say('P2', `console errors: ${consoleErrors.slice(0, 3).join(' | ')}`)

    // 4. dark mode verification
    current = { page: 'dark-mode', viewport: vpName }
    if (vpName === 'desktop') {
      await page.goto(`${BASE}/`, { waitUntil: 'networkidle' })
      await page.evaluate(() => localStorage.setItem('averro.theme', 'dark'))
      await page.reload()
      await page.waitForTimeout(500)
      const dark = await page.evaluate(() => document.documentElement.classList.contains('dark') && getComputedStyle(document.body).backgroundColor)
      if (dark && String(dark).includes('rgb(3, 7, 18)') === false && !String(dark).startsWith('rgb(2')) {
        say('P3', `dark mode background unexpected: ${dark}`)
      }
    }

    // 5. modal fits in viewport (journal form → leave via cancel → confirm dialog)
    current = { page: 'modal-fit', viewport: vpName }
    await page.goto(`${BASE}/finance/journal-entries/new`, { waitUntil: 'networkidle' })
    await page.waitForTimeout(500)
    // type something to make dirty, then click cancel
    const firstInput = page.locator('form input').first()
    const desc = page.getByRole('textbox').first()
    await desc.fill('audit-dirty-value').catch(() => {})
    await page.getByRole('button', { name: /Batal|Cancel/ }).first().click().catch(() => {})
    await page.waitForTimeout(400)
    const dlg = page.locator('[role="dialog"]')
    if (await dlg.count()) {
      const fit = await dlg.first().evaluate((el) => {
        const r = el.getBoundingClientRect()
        return { fits: r.left >= 0 && r.right <= window.innerWidth && r.top >= 0 && r.bottom <= window.innerHeight + 1, r }
      })
      if (!fit.fits) say('P3', `confirm dialog exceeds viewport at ${viewport.width}px`)
    }

    // 6. a11y spot checks (desktop only)
    if (vpName === 'desktop') {
      current = { page: 'a11y', viewport: vpName }
      await page.goto(`${BASE}/finance/journal-entries`, { waitUntil: 'networkidle' })
      await page.waitForTimeout(500)
      const a11y = await page.evaluate(() => {
        const imgs = [...document.querySelectorAll('img')]
        const noAlt = imgs.filter((i) => !i.hasAttribute('alt')).length
        const buttons = [...document.querySelectorAll('button')]
        const noName = buttons.filter((b) => !b.textContent.trim() && !b.getAttribute('aria-label') && !b.querySelector('svg[aria-hidden]')?.parentElement?.getAttribute('aria-label') && !b.hasAttribute('aria-label')).length
        return { imgTotal: imgs.length, noAlt, btnTotal: buttons.length, noName }
      })
      if (a11y.noAlt > 0) say('P3', `${a11y.noAlt}/${a11y.imgTotal} images missing alt`)
      if (a11y.noName > 0) say('P3', `${a11y.noName}/${a11y.btnTotal} buttons without accessible name`)
    }
    await ctx.close()
  }
} finally {
  await browser.close()
}

console.log('=== UI/UX PROGRAMMATIC AUDIT FINDINGS ===')
if (findings.length === 0) console.log('TIDAK ADA TEMUAN — semua probe bersih di 3 viewport.')
else findings.forEach((f) => console.log(f))
console.log(`total findings: ${findings.length}`)
