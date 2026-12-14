import { expect, test } from '@playwright/test'

/**
 * E2E — inventory flow (warehouse ops persona).
 * Dashboard → warehouse master → item search → 3D warehouse map.
 */

test.beforeEach(async ({ page }) => {
  await page.goto('/login')
  await page.fill('input[type=email]', 'rudi@majujaya.co.id')
  await page.fill('input[type=password]', 'averro123')
  await page.getByRole('button', { name: 'Masuk' }).click()
  await page.waitForURL('/')
})

test('inventory dashboard shows stock value and low stock KPIs', async ({ page }) => {
  await page.goto('/inventory')
  await expect(page.getByText('Nilai Persediaan')).toBeVisible()
  await expect(page.getByText('Di Bawah Titik Pesan')).toBeVisible()
})

test('warehouse master lists sites with utilization and opens detail', async ({ page }) => {
  await page.goto('/inventory/warehouses')
  await expect(page.getByRole('heading', { name: 'Gudang (Master Lokasi)' })).toBeVisible()
  await expect(page.getByText('Gudang Jakarta Pusat').first()).toBeVisible({ timeout: 20_000 })
  // open detail modal
  const row = page.locator('tbody tr').filter({ hasText: 'Gudang Jakarta Pusat' }).first()
  await row.click()
  await expect(page.getByText('Nilai stok per kategori')).toBeVisible()
  await expect(page.getByText('Item bernilai terbesar')).toBeVisible()
})

test('item master search narrows the item table', async ({ page }) => {
  await page.goto('/inventory/items')
  await expect(page.getByRole('heading', { name: /Item/ })).toBeVisible()
  const input = page.getByPlaceholder('Cari kode / nama / kategori…')
  await input.fill('Polytron')
  await expect(page.locator('tbody tr').filter({ hasText: 'Polytron' })).toHaveCount(1, { timeout: 10_000 })
})

test('3D warehouse map mounts a WebGL canvas with KPI context', async ({ page }) => {
  await page.goto('/inventory/warehouse-3d')
  await expect(page.getByRole('heading', { name: 'Peta Gudang 3D' })).toBeVisible()
  await expect(page.getByText('Total Bin')).toBeVisible()
  await expect(page.locator('canvas')).toHaveCount(1, { timeout: 20_000 })
  // legend explains utilization colors
  await expect(page.getByText('Legenda okupansi bin')).toBeVisible()
})

test('stock ledger opens for warehouse ops', async ({ page }) => {
  await page.goto('/inventory/stock-ledger')
  await expect(page.getByRole('heading', { name: /Kartu Stok/ })).toBeVisible()
})
