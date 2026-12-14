import { expect, test } from '@playwright/test'

/**
 * E2E — RBAC enforcement in the UI (frontend is UX-only; backend still
 * the security boundary). ESS employee without admin permissions is
 * redirected to the forbidden page.
 */

test.beforeEach(async ({ page }) => {
  await page.goto('/login')
  await page.fill('input[type=email]', 'budi@majujaya.co.id')
  await page.fill('input[type=password]', 'averro123')
  await page.getByRole('button', { name: 'Masuk' }).click()
  await page.waitForURL('/')
})

test('ESS employee is blocked from admin users', async ({ page }) => {
  await page.goto('/admin/users')
  await expect(page).toHaveURL(/\/403/)
})

test('ESS employee is blocked from finance journals', async ({ page }) => {
  await page.goto('/finance/journal-entries')
  await expect(page).toHaveURL(/\/403/)
})

test('ESS employee can still reach their profile', async ({ page }) => {
  await page.goto('/profile')
  await expect(page.locator('main')).toBeVisible()
})
