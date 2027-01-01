import { test, expect } from '@playwright/test'
import { testConfig } from './test.config'

/**
 * Image Loading Tests
 *
 * These tests verify that images load correctly when the site is built.
 * The tests check that images in the header and hero section are visible
 * and load properly with successful HTTP responses.
 *
 * Note: The hero image is a local asset (/Images/figma-hero-img.webp) that
 * should load correctly in all deployment scenarios including GitHub Pages.
 * Test expectations use values from test.config.ts for easy customization.
 */

test.describe('Image Loading', () => {
  test('images should load correctly and be visible', async ({ page }) => {
    // Navigate to the homepage
    await page.goto('/')

    // Find the logo images
    const headerLogo = page.locator(`header a[href="/"] img[alt="${testConfig.logo.headerAlt}"]`)
    const heroImage = page.locator(`img[alt="${testConfig.logo.heroAlt}"]`)

    // Verify both images are visible (meaning they loaded successfully)
    await expect(headerLogo).toBeVisible()
    await expect(heroImage).toBeVisible()

    // Verify the header logo has a src attribute
    const headerSrc = await headerLogo.getAttribute('src')
    expect(headerSrc).toBeTruthy()

    // Verify the hero image has a src attribute
    const heroSrc = await heroImage.getAttribute('src')
    expect(heroSrc).toBeTruthy()
  })

  test('hero image should load from local assets', async ({ page }) => {
    // Listen for image requests
    const imageRequests: Array<{ url: string; status: number }> = []

    page.on('response', (response) => {
      if (response.url().includes('figma-hero-img')) {
        imageRequests.push({
          url: response.url(),
          status: response.status(),
        })
      }
    })

    // Navigate to the homepage
    await page.goto('/')

    // Wait for hero image to be visible
    const heroImage = page.locator(`img[alt="${testConfig.logo.heroAlt}"]`)
    await expect(heroImage).toBeVisible()

    // Verify at least one image request was made for the hero image
    expect(imageRequests.length).toBeGreaterThan(0)

    // Verify all image requests returned 200 OK
    for (const request of imageRequests) {
      expect(request.status).toBe(200)
    }
  })

  test('no picture shows square corners inside a round frame', async ({ page }) => {
    await page.goto('/')
    // A picture in a circular frame must be clipped to a circle, or be small
    // enough to sit inside it (an icon on a round badge). The neutral hero
    // placeholder was once a solid square whose corners reached past its round
    // white frame on live charity sites.
    const showingCorners = await page.evaluate(() => {
      const isCircle = (el: Element) => {
        const { width, height } = el.getBoundingClientRect()
        if (width < 80 || Math.abs(width - height) > 2) return false
        const radius = getComputedStyle(el).borderTopLeftRadius
        const px = radius.endsWith('%') ? (parseFloat(radius) / 100) * width : parseFloat(radius)
        return px >= width / 2 - 1
      }
      const reachesOutside = (img: Element, frame: Element) => {
        const i = img.getBoundingClientRect()
        const f = frame.getBoundingClientRect()
        const cx = f.left + f.width / 2
        const cy = f.top + f.height / 2
        return [i.left, i.right].some((x) =>
          [i.top, i.bottom].some((y) => Math.hypot(x - cx, y - cy) > f.width / 2 + 1)
        )
      }
      return Array.from(document.images)
        .filter((img) => {
          let clipped = isCircle(img)
          let outside = false
          let el = img.parentElement
          for (let depth = 0; el && depth < 4; depth += 1, el = el.parentElement) {
            if (!isCircle(el)) continue
            if (getComputedStyle(el).overflowX !== 'visible') clipped = true
            if (reachesOutside(img, el)) outside = true
          }
          return outside && !clipped
        })
        .map((img) => img.currentSrc || img.src)
    })
    expect(showingCorners).toEqual([])
  })

  // Temporarily disabled: This test checks natural dimensions which don't work reliably in CI
  // The test passes locally but fails on GitHub Actions
  // TODO: Investigate why naturalWidth/naturalHeight return 0 in CI despite image being visible
  test.skip('images have natural dimensions indicating successful load', async ({ page }) => {
    // Navigate to the homepage
    await page.goto('/')

    // Find the hero image
    const heroImage = page.locator(`img[alt="${testConfig.logo.heroAlt}"]`)

    // Wait for the image to be visible
    await expect(heroImage).toBeVisible()

    // Verify the image has loaded by checking it has natural dimensions
    const naturalWidth = await heroImage.evaluate((img: HTMLImageElement) => img.naturalWidth)
    const naturalHeight = await heroImage.evaluate((img: HTMLImageElement) => img.naturalHeight)

    // The image should have dimensions greater than 0 if loaded correctly
    expect(naturalWidth).toBeGreaterThan(0)
    expect(naturalHeight).toBeGreaterThan(0)
  })
})
