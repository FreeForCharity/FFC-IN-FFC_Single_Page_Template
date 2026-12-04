import { test, expect } from '@playwright/test'

/**
 * The cookie-policy tables scroll inside their own box on a phone instead of
 * widening the page (Modern Web Guidance: ui-components/responsive-table). A
 * table wider than its box becomes a labelled region the keyboard can reach;
 * one that fits adds no landmark or tab stop.
 */
test.use({ viewport: { width: 320, height: 700 } })

test('cookie tables do not widen the page at 320px', async ({ page }) => {
  await page.goto('/cookie-policy/', { waitUntil: 'domcontentloaded' })
  await expect(page.locator('table').first()).toBeAttached()
  const pageOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth
  )
  expect(pageOverflow).toBeLessThanOrEqual(0)
})

test('the cookie tables name their columns for screen readers', async ({ page }) => {
  await page.goto('/cookie-policy/', { waitUntil: 'domcontentloaded' })
  await expect(page.getByRole('columnheader', { name: 'Cookie Name' }).first()).toHaveAttribute(
    'scope',
    'col'
  )
})

test('a cookie table too wide for a phone can be scrolled with the keyboard', async ({ page }) => {
  await page.goto('/cookie-policy/', { waitUntil: 'domcontentloaded' })
  // Hydration measures each table; at least one is wider than its box here.
  const region = page.locator('[data-overflowing="true"]').first()
  await expect(region).toHaveAttribute('tabindex', '0')
  await expect(region).toHaveAttribute('role', 'region')
  await expect(region).toHaveAttribute('aria-label', /.+/)
  await region.focus()
  await page.keyboard.press('ArrowRight')
  await expect.poll(() => region.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0)
})

test('a table that fits on a wide screen adds no landmark or tab stop', async ({ page }) => {
  await page.goto('/cookie-policy/', { waitUntil: 'domcontentloaded' })
  // Wait until hydration has measured the tables (one overflows at 320px), so
  // the wide-screen check below reads a measurement, not the server default.
  await expect(page.locator('[data-overflowing="true"]').first()).toBeAttached()
  await page.setViewportSize({ width: 1280, height: 800 })
  await expect(page.locator('[data-overflowing="true"]')).toHaveCount(0)
  await expect(page.getByRole('region', { name: 'Essential cookies' })).toHaveCount(0)
  await expect(page.locator('table').first().locator('..')).not.toHaveAttribute('tabindex')
})
