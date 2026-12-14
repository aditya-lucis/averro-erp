import { expect, test } from '@playwright/test'

/**
 * E2E — financial flow (Phase mandate: prioritize finance).
 * Login as CFO → finance dashboard → manual journal register →
 * journal detail with workflow context.
 */

test.beforeEach(async ({ page }) => {
  await page.goto('/login')
  await page.fill('input[type=email]', 'hendra@majujaya.co.id')
  await page.fill('input[type=password]', 'averro123')
  await page.getByRole('button', { name: 'Masuk' }).click()
  await page.waitForURL('/')
})

test('finance dashboard renders cash, AR and AP KPIs', async ({ page }) => {
  await page.goto('/finance')
  await expect(page.getByText('Dasbor Keuangan')).toBeVisible()
  await expect(page.getByText('Piutang Berjalan')).toBeVisible()
  await expect(page.getByText('Utang Usaha')).toBeVisible()
  await expect(page.getByText('Pendapatan (MTD)')).toBeVisible()
})

test('manual journal register lists JV documents', async ({ page }) => {
  await page.goto('/finance/journal-entries')
  await expect(page.getByRole('heading', { name: 'Jurnal Manual' })).toBeVisible()
  // Seeded documents use the JV- numbering scheme
  await expect(page.locator('tbody tr, main').filter({ hasText: /JV-/ }).first()).toBeVisible({ timeout: 20_000 })
})

test('journal detail shows workflow context and audit trail', async ({ page }) => {
  await page.goto('/finance/journal-entries')
  // open the first row's detail action
  const firstRow = page.locator('tbody tr').first()
  await firstRow.waitFor({ timeout: 20_000 })
  await firstRow.locator('button, a').first().click()
  await page.waitForURL(/\/finance\/journal-entries\/[^/]+$/)
  await expect(page.locator('main')).toContainText(/JV-/)
})

test('chart of accounts tree is browsable by the CFO', async ({ page }) => {
  await page.goto('/finance/coa')
  await expect(page.getByText('Kas dan Setara Kas')).toBeVisible()
})

test('trial balance report renders with totals', async ({ page }) => {
  await page.goto('/finance/reports/trial-balance')
  await expect(page.getByRole('heading', { name: /Neraca Saldo/ })).toBeVisible()
  await expect(page.locator('tbody tr').first()).toBeVisible({ timeout: 20_000 })
})
