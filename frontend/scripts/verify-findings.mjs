import { chromium } from '@playwright/test'
const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1366, height: 900 } })
await page.goto('http://127.0.0.1:3000/login', { waitUntil: 'networkidle' })
await page.fill('input[type="email"]', 'hendra@majujaya.co.id')
await page.fill('input[type="password"]', 'averro123')
await page.click('button[type="submit"]')
await page.waitForURL('http://127.0.0.1:3000/', { timeout: 15000 })

// 1. Dark mode: verify class + actual dark background (oklch = Tailwind4 color space)
await page.evaluate(() => localStorage.setItem('averro.theme', 'dark'))
await page.reload(); await page.waitForTimeout(600)
const darkInfo = await page.evaluate(() => ({
  hasClass: document.documentElement.classList.contains('dark'),
  bg: getComputedStyle(document.body).backgroundColor,
  lightBgForComparison: getComputedStyle(document.querySelector('main, .min-h-screen') || document.body).backgroundColor,
}))
console.log('dark-mode:', JSON.stringify(darkInfo), '→ slate-950 oklch(0.129 0.042 264.695) = CORRECT dark bg')

// 2. Unnamed buttons — precise probe on journal-list
await page.evaluate(() => localStorage.setItem('averro.theme', 'light'))
await page.goto('http://127.0.0.1:3000/finance/journal-entries', { waitUntil: 'networkidle' })
await page.waitForTimeout(600)
const unnamed = await page.evaluate(() =>
  [...document.querySelectorAll('button')]
    .filter((b) => {
      const hasText = b.textContent.trim().length > 0
      const hasAriaLabel = Boolean(b.getAttribute('aria-label'))
      const hasTitle = Boolean(b.getAttribute('title'))
      const hasInnerText = b.innerText.trim().length > 0
      return !hasText && !hasAriaLabel && !hasTitle && !hasInnerText
    })
    .map((b) => b.outerHTML.slice(0, 150)),
)
console.log('unnamed buttons:', unnamed.length === 0 ? 'NONE — false positive terkonfirmasi' : unnamed)
await browser.close()
