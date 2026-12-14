import { expect, test } from '@playwright/test'

/**
 * E2E — authentication & route guards.
 * Critical path: unauthenticated redirect, bad credentials, demo login,
 * and session teardown.
 */

test('unauthenticated visit to a protected route redirects to /login', async ({ page }) => {
  await page.goto('/finance/journal-entries')
  await expect(page).toHaveURL(/\/login/)
  expect(page.url()).toContain('redirect=/finance/journal-entries')
})

test('wrong credentials show an inline error and stay on /login', async ({ page }) => {
  await page.goto('/login')
  await page.fill('input[type=email]', 'hendra@majujaya.co.id')
  await page.fill('input[type=password]', 'password-salah')
  await page.getByRole('button', { name: 'Masuk' }).click()
  await expect(page.locator('[role=alert]')).toBeVisible()
  await expect(page).toHaveURL(/\/login/)
})

test('demo account buttons prefill credentials', async ({ page }) => {
  await page.goto('/login')
  await page.getByRole('button', { name: /CFO — Finance Manager/ }).click()
  await expect(page.locator('input[type=email]')).toHaveValue('hendra@majujaya.co.id')
  await expect(page.locator('input[type=password]')).toHaveValue('averro123')
})

test('CFO logs in and lands on the dashboard', async ({ page }) => {
  await page.goto('/login')
  await page.fill('input[type=email]', 'hendra@majujaya.co.id')
  await page.fill('input[type=password]', 'averro123')
  await page.getByRole('button', { name: 'Masuk' }).click()
  await page.waitForURL('/')
  await expect(page.getByText('Hendra Wibowo')).toBeVisible()
  // Finance KPIs render for the CFO persona
  await expect(page.getByText('Piutang Berjalan')).toBeVisible()
})

test('session teardown returns the user to /login on next navigation', async ({ page }) => {
  await page.goto('/login')
  await page.fill('input[type=email]', 'hendra@majujaya.co.id')
  await page.fill('input[type=password]', 'averro123')
  await page.getByRole('button', { name: 'Masuk' }).click()
  await page.waitForURL('/')
  // Simulate token expiry: clear persisted session and reload a protected route
  await page.evaluate(() => localStorage.clear())
  await page.goto('/finance/journal-entries')
  await expect(page).toHaveURL(/\/login/)
})
