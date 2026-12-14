import { expect, test } from '@playwright/test'

/**
 * E2E — BI natural-language query (Wisdom Engine NLQ).
 * Finance manager asks a question and gets table + chart + narrative.
 */

test.beforeEach(async ({ page }) => {
  await page.goto('/login')
  await page.fill('input[type=email]', 'hendra@majujaya.co.id')
  await page.fill('input[type=password]', 'averro123')
  await page.getByRole('button', { name: 'Masuk' }).click()
  await page.waitForURL('/')
})

test('NLQ answers a receivables question with a data table and chart', async ({ page }) => {
  await page.goto('/bi/ask')
  await expect(page.getByRole('heading', { name: 'Tanya Data (NLQ)' })).toBeVisible()

  const input = page.getByPlaceholder('Contoh: berapa piutang per pelanggan saat ini?')
  await input.fill('Berapa piutang per pelanggan saat ini?')
  await page.getByRole('button', { name: 'Tanya' }).click()

  // headline + seeded customer row from AR invoices
  await expect(page.getByRole('heading', { name: 'Piutang usaha per pelanggan (faktur POSTED/APPROVED)' })).toBeVisible({ timeout: 20_000 })
  await expect(page.locator('tbody tr').first()).toBeVisible()
  // the translated SQL block is shown for transparency
  await expect(page.getByText('Kueri terjemahan (SQL)')).toBeVisible()
  // Wisdom Engine attribution + narrative card
  await expect(page.getByText('Wisdom Engine NLQ')).toBeVisible()
  await expect(page.getByText('Narasi Wisdom Engine')).toBeVisible()
  // chart renders (bar for this intent)
  await expect(page.locator('canvas').first()).toBeVisible({ timeout: 20_000 })
})

test('suggested question chips trigger queries directly', async ({ page }) => {
  await page.goto('/bi/ask')
  await page.getByRole('button', { name: 'Item stok bernilai terbesar' }).click()
  await expect(page.getByRole('heading', { name: 'Top 10 item bernilai stok terbesar' })).toBeVisible({ timeout: 20_000 })
})

test('NLQ history records the session questions', async ({ page }) => {
  await page.goto('/bi/ask')
  await page.getByRole('button', { name: 'Nilai stok per gudang' }).click()
  await expect(page.getByRole('heading', { name: 'Nilai stok per gudang' })).toBeVisible({ timeout: 20_000 })
  await expect(page.getByText('Riwayat pertanyaan sesi ini')).toBeVisible()
})

test('BI NLQ is permission-guarded for ESS users', async ({ page }) => {
  // ESS employee lacks bi.analytics.read → route guard must reject
  await page.goto('/login')
  await page.evaluate(() => localStorage.clear())
  await page.goto('/login')
  await page.fill('input[type=email]', 'budi@majujaya.co.id')
  await page.fill('input[type=password]', 'averro123')
  await page.getByRole('button', { name: 'Masuk' }).click()
  await page.waitForURL('/')
  await page.goto('/bi/ask')
  await expect(page).toHaveURL(/\/403/)
})
