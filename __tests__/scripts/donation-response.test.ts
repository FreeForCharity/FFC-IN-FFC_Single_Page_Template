import { createRequire } from 'module'
import path from 'path'

const requireScript = createRequire(path.join(process.cwd(), 'package.json'))
const { classifyDonationResponse } = requireScript('./scripts/classify-donation-response.cjs')

const block = {
  provider: 'zeffy',
  status: 403,
  server: 'cloudflare',
  body: '<title>Attention Required! | Cloudflare</title><h1>Sorry, you have been blocked</h1>',
}

describe('donation response classification', () => {
  it('reports the exact observed Zeffy challenge as unverified by automation', () => {
    expect(classifyDonationResponse(block)).toBe('automation-blocked')
  })
  it.each([
    { ...block, status: 404 },
    { ...block, server: 'nginx' },
    { ...block, body: 'Forbidden' },
    { ...block, body: '<h1>Sorry, you have been blocked</h1>' },
  ])('keeps ordinary errors as failures: %j', (response) => {
    expect(classifyDonationResponse(response)).toBe('unreachable')
  })
  // Cloudflare's managed challenge carries `cf-mitigated: challenge`.
  const managed = {
    provider: 'zeffy',
    status: 403,
    server: 'cloudflare',
    mitigated: 'challenge',
    body: '<title>Just a moment...</title>',
  }
  it("reports Zeffy's Cloudflare managed challenge as unverified by automation", () => {
    expect(classifyDonationResponse(managed)).toBe('automation-blocked')
  })
  it.each([
    { ...managed, mitigated: '' },
    { ...managed, mitigated: 'block' },
    { ...managed, server: 'nginx' },
    { ...managed, status: 404 },
  ])('keeps anything short of the managed-challenge header a failure: %j', (response) => {
    expect(classifyDonationResponse(response)).toBe('unreachable')
  })
  // Shape measured 2026-11-12: identical for a live hosted button and a made-up one.
  const dataDome = {
    provider: 'paypal',
    status: 403,
    server: '',
    body: '<html lang="en"><head><title>paypal.com</title><script>var re=new RegExp(\'datadome=([^;]+)\')</script>',
  }
  // Shape measured 2026-12-14 (FFC-EX-veteranscarecharity.org): no `datadome` in
  // the body any more, only the ddc.paypal.com loader.
  const dataDome2026 = {
    provider: 'paypal',
    status: 403,
    server: 'cloudflare',
    body: "<html lang=\"en\"><head><title>paypal.com</title></head><body><p id=\"cmsg\">Please enable JS and disable any ad blocker</p><script>var dd={'rt':'c','host':'geo.ddc.paypal.com'}</script><script src=\"https://ct.ddc.paypal.com/c.js\"></script></body></html>",
  }
  it.each([
    dataDome,
    dataDome2026,
    { ...dataDome, body: '<title>paypal.com</title>Forbidden' },
    { ...dataDome, body: '' },
    { ...block, provider: 'paypal' },
    { ...managed, provider: 'paypal' },
  ])('reports any PayPal 403 (a bot wall) as unverified by automation: %j', (response) => {
    expect(classifyDonationResponse(response)).toBe('automation-blocked')
  })
  it.each([
    { ...dataDome, provider: 'zeffy' },
    { ...dataDome, status: 404 },
    { ...dataDome, status: 500 },
    { ...dataDome, status: 0 },
    { ...dataDome2026, provider: 'givebutter' },
  ])('keeps every other PayPal failure, and non-PayPal 403s, a failure: %j', (response) => {
    expect(classifyDonationResponse(response)).toBe('unreachable')
  })
  it('accepts a successful provider response', () => {
    expect(classifyDonationResponse({ provider: 'zeffy', status: 200 })).toBe('reachable')
  })
  it('keeps connection failures as failures', () => {
    expect(classifyDonationResponse({ provider: 'zeffy', status: 0 })).toBe('unreachable')
  })
})
