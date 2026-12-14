/**
 * Which post-deploy smoke checks apply to this site.
 *
 * A workflow-702 faithful copy serves the charity's own captured WordPress
 * pages, not the FFC Next.js home page, so its <head> can never carry the
 * template's CSP meta, theme-color, Open Graph/Twitter tags, referrer meta or
 * web manifest. On a copy those checks are reported as warnings instead of
 * failing the deploy run. Everything else (pages answer 200, policy pages,
 * robots.txt, sitemap, security.txt, favicon) still fails as before.
 *
 * The site kind comes from `siteKind` in .github/smoke.config.json
 * ("faithful-copy" or "template"). Without it, a repo carrying
 * `_disabled_template_routes/` (the folder 702 parks the template routes in)
 * is a faithful copy; 702 cannot write under .github/, so new copies are
 * covered without a manual step.
 */
const fs = require('fs')
const path = require('path')

const FAITHFUL_COPY = 'faithful-copy'
const TEMPLATE = 'template'

const TEMPLATE_ONLY_CHECKS = [
  /^home has Content-Security-Policy <meta>$/,
  /^home has <meta name="theme-color">$/,
  /^home has Open Graph title$/,
  /^home has Twitter card meta$/,
  /^home advertises strict referrer policy$/,
  /manifest/i,
]

function readSiteKind(root) {
  try {
    const cfg = JSON.parse(fs.readFileSync(path.join(root, '.github', 'smoke.config.json'), 'utf8'))
    if (cfg && typeof cfg === 'object' && !Array.isArray(cfg)) {
      const kind = String(cfg.siteKind ?? '')
        .trim()
        .toLowerCase()
      if (kind === FAITHFUL_COPY || kind === TEMPLATE) return kind
    }
  } catch {
    // No config, or one the workflow's own validation step will report.
  }
  return fs.existsSync(path.join(root, '_disabled_template_routes')) ? FAITHFUL_COPY : TEMPLATE
}

function isTemplateOnlyCheck(name) {
  return TEMPLATE_ONLY_CHECKS.some((re) => re.test(String(name)))
}

module.exports = { FAITHFUL_COPY, TEMPLATE, readSiteKind, isTemplateOnlyCheck }
