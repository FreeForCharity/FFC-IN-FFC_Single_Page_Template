/** A provider challenge means automation could not verify the form, not that it works. */
function classifyDonationResponse({ provider, status, server = '', body = '', mitigated = '' }) {
  const cloudflareBlock =
    provider === 'zeffy' &&
    status === 403 &&
    /cloudflare/i.test(server) &&
    /Attention Required!\s*(?:&#124;|\|)\s*Cloudflare/i.test(body) &&
    /Sorry, you have been blocked/i.test(body)
  // Cloudflare's managed (JS) challenge -- "Just a moment..." -- is the other
  // page Zeffy's edge serves to automation. Cloudflare marks exactly that
  // response with the `cf-mitigated: challenge` header, so require the header
  // rather than guessing from page text.
  const cloudflareChallenge =
    provider === 'zeffy' &&
    status === 403 &&
    /cloudflare/i.test(server) &&
    /^\s*challenge\s*$/i.test(mitigated)
  // PayPal answers every automated request -- a live hosted button and a made-up
  // one alike -- with a DataDome bot wall, so a 403 from PayPal says nothing
  // about whether the button works. The wall's page text has changed more than
  // once (2026-11-12 it named `datadome` in the body; 2026-12-14 it only loads
  // ct.ddc.paypal.com and puts `x-datadome: protected` in a header), and each
  // change turned every PayPal site red. So any PayPal 403 is reported as
  // unverified by automation (a warning), never as a dead donation link.
  // Other PayPal statuses (404, 5xx, connection failure) still fail.
  const dataDomeBlock = provider === 'paypal' && status === 403
  if (cloudflareBlock || cloudflareChallenge || dataDomeBlock) return 'automation-blocked'
  return status >= 200 && status < 400 ? 'reachable' : 'unreachable'
}

module.exports = { classifyDonationResponse }
