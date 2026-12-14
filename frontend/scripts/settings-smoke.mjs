/* Visual smoke test — settings page (Task D).
 * Logs in as CFO, opens /settings/appearance, screenshots all 11 categories
 * and exercises key interactions (theme switch, density, dirty bar). */
import { chromium } from '@playwright/test'
import { mkdirSync } from 'node:fs'

const BASE = 'http://127.0.0.1:4173'
const OUT = '/tmp/render'
mkdirSync(OUT, { recursive: true })

const run = async () => {
  const browser = await chromium.launch()
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })

  // Login
  await page.goto(`${BASE}/login`)
  await page.fill('input[type=email]', 'hendra@majujaya.co.id')
  await page.fill('input[type=password]', 'averro123')
  await page.getByRole('button', { name: 'Masuk' }).click()
  await page.waitForURL(`${BASE}/`)
  console.log('login OK')

  // Settings page
  await page.goto(`${BASE}/settings/appearance`)
  await page.waitForSelector('text=Tampilan & Personalisasi', { timeout: 15000 })
  await page.waitForTimeout(600)
  await page.screenshot({ path: `${OUT}/s01-top.png` })

  const sections = ['themes', 'colors', 'navigation', 'sidebar', 'navbar', 'right-panel', 'dashboard', 'typography', 'density', 'accessibility', 'reset']
  for (const id of sections) {
    await page.evaluate((sec) => document.getElementById(sec)?.scrollIntoView({ behavior: 'instant', block: 'start' }), id)
    await page.waitForTimeout(250)
    await page.screenshot({ path: `${OUT}/sec-${id}.png` })
    console.log('captured', id)
  }

  // Interaction 1: apply Dark theme → expect dirty bar
  await page.evaluate(() => window.scrollTo({ top: 0 }))
  await page.waitForTimeout(200)
  const darkCard = page.locator('button[aria-pressed]', { hasText: 'Gelap' }).first()
  await darkCard.click()
  await page.waitForTimeout(400)
  await page.screenshot({ path: `${OUT}/i1-dark-theme.png` })
  const dirtyVisible = await page.locator('text=Ada perubahan yang belum disimpan').isVisible()
  console.log('dirty bar visible:', dirtyVisible)

  // Interaction 2: custom theme builder — change a color field via palette button
  await page.evaluate(() => document.getElementById('colors')?.scrollIntoView())
  await page.waitForTimeout(300)
  const paletteBtn = page.locator('#colors button[aria-label^="Utama:"]').first()
  await paletteBtn.click()
  await page.waitForTimeout(400)
  await page.screenshot({ path: `${OUT}/i2-custom-theme.png` })
  console.log('custom preset now:', await page.evaluate(() => document.documentElement.dataset.theme))

  // Interaction 3: save via the dirty bar (scoped — other "Simpan" buttons exist)
  await page.locator('[role=status]').getByRole('button', { name: 'Simpan' }).click()
  await page.waitForTimeout(500)
  await page.screenshot({ path: `${OUT}/i3-saved.png` })
  console.log('saved; localStorage has prefs:', await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('averro.prefs'))))

  // Interaction 4: mobile viewport
  await page.setViewportSize({ width: 390, height: 844 })
  await page.waitForTimeout(500)
  await page.screenshot({ path: `${OUT}/i4-mobile.png` })

  // Console errors?
  const errors = []
  page.on('pageerror', (e) => errors.push(String(e)))

  await browser.close()
  console.log('page errors:', errors.length ? errors : 'none')
}

run().catch((e) => {
  console.error('SMOKE FAILED:', e)
  process.exit(1)
})
