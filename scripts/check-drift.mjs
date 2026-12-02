#!/usr/bin/env node
/**
 * FFC drift guard — runs in CI and as a pre-commit hook.
 *
 * Catches common ways a child site can drift away from FFC best practices:
 *  1. Top-level route folders under src/app/ that are not kebab-case
 *     (SEO requirement per Google Search Central).
 *  2. Hardcoded `/Images/...`, `/Svgs/...`, or `/videos/...` paths and
 *     `${basePath}/...` template literals missing `assetPath()`.
 *  3. Common secret patterns committed under src/ or public/.
 *  4. The template's placeholder URL `ffcworkingsite1.org` left in source
 *     or public files after a child site rebrands.
 *  5. Two CSPs (public/_headers and src/app/layout.tsx meta tag) drifting
 *     out of sync on third-party origins.
 *  6. Leftover Free For Charity brand identity (org name, freeforcharity.org
 *     URLs, EIN, phone, @freeforcharity.org emails) in rendered pages/
 *     components after a child site rebrands — the footer platform-credit
 *     attribution is the one allowlisted exception. This is the enforced
 *     complement to the advisory `pnpm run check:rebrand` config/data checklist.
 *     The retired "Free For Charity Donation Policy" page and footer link
 *     (see check 9) are tolerated here, as warnings, during the fleet rollout.
 *  7. A workflow passing `static_site_generator: next` to
 *     actions/configure-pages while this repo's Next config is TypeScript —
 *     the action then writes its own next.config.js and the repo's real
 *     config is discarded on every deploy.
 *  8. Fonts loaded from Google — a `next/font/google` import or a
 *     fonts.googleapis.com / fonts.gstatic.com reference under src/. The
 *     build must never contact Google; fonts are self-hosted via
 *     next/font/local.
 *  9. The retired second donation policy. The FFC footer standard is ONE
 *     donation policy per site, the site's own (/donation-policy). A
 *     leftover src/app/free-for-charity-donation-policy/ page, or any link to
 *     /free-for-charity-donation-policy, is reported as a WARNING so a site
 *     made before the change is told to remove it without its CI going red.
 * 10. Pixel font sizes or line heights in Tailwind classes (`text-[14px]`,
 *     `leading-[24px]`). The layout opts into the visitor's OS text size
 *     with <meta name="text-scale">, which only scales rem/em sizes, so a px
 *     size stays small for someone who asked for bigger text. Reported as a
 *     WARNING so a child site made before the change is not turned red.
 *
 * Run: `node scripts/check-drift.mjs` or `pnpm run check:drift`.
 * Always resolves paths relative to the repo root, so it works regardless
 * of the CWD a developer invokes it from.
 * Exits non-zero on errors; warnings do not fail the check.
 */
import { readdir, readFile, stat } from 'node:fs/promises'
import { dirname, join, relative, sep } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

// Anchor everything to the repo root (scripts/check-drift.mjs lives one
// level down) so the check produces the same result no matter where it's
// invoked from. Previously this used process.cwd() which silently scanned
// nothing if you ran the script from a subdirectory.
const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url))
const ROOT = join(SCRIPT_DIR, '..')
const APP_DIR = join(ROOT, 'src', 'app')
const SRC_DIR = join(ROOT, 'src')
const errors = []
const warnings = []

const KEBAB_CASE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
// App router conventions we don't want to flag.
const APP_RESERVED = new Set(['api', '_components', '_lib'])
// Single-file conventions (have a leading dot or @-symbol) handled separately.

async function walk(dir, predicate, results = []) {
  let entries
  try {
    entries = await readdir(dir, { withFileTypes: true })
  } catch {
    return results
  }
  for (const entry of entries) {
    const full = join(dir, entry.name)
    if (entry.isDirectory()) {
      if (entry.name === 'node_modules' || entry.name.startsWith('.')) continue
      await walk(full, predicate, results)
    } else if (predicate(entry.name)) {
      results.push(full)
    }
  }
  return results
}

async function checkKebabCaseRoutes() {
  let entries
  try {
    entries = await readdir(APP_DIR, { withFileTypes: true })
  } catch {
    return
  }
  for (const entry of entries) {
    if (!entry.isDirectory()) continue
    if (entry.name.startsWith('(') || entry.name.startsWith('_')) continue
    if (entry.name.startsWith('@')) continue
    if (APP_RESERVED.has(entry.name)) continue
    if (!KEBAB_CASE.test(entry.name)) {
      errors.push(
        `Route folder "src/app/${entry.name}" is not kebab-case (SEO requirement). ` +
          `Rename it to lowercase letters and digits separated by hyphens.`
      )
    }
  }
}

function lineAt(body, index) {
  return body.slice(0, index).split('\n').length
}

// True if the match is inside a `//` or `/* */` comment. Coarse but cheap:
// looks at the line preceding the match for `//` and at the body before
// the match for an unclosed `/*`.
function insideComment(body, index) {
  const lineStart = body.lastIndexOf('\n', index - 1) + 1
  const line = body.slice(lineStart, index)
  if (/(^|[^:])\/\//.test(line)) return true
  const beforeOpen = body.lastIndexOf('/*', index)
  if (beforeOpen === -1) return false
  const beforeClose = body.lastIndexOf('*/', index)
  return beforeOpen > beforeClose
}

async function checkAssetPathUsage() {
  const files = await walk(SRC_DIR, (n) => /\.(tsx?|jsx?)$/.test(n))
  // Match raw string literals like "/Images/foo.png", "/Svgs/bar.svg",
  // or "/videos/x.mp4" that aren't wrapped by assetPath(). We also flag
  // template-literal patterns like `${basePath}/Images/...` since that
  // is the anti-pattern assetPath() exists to replace.
  //
  // As of the round-2 cleanup these are ERRORS rather than warnings —
  // the codebase is clean and any new occurrence is a real bug
  // (the resource will 404 on GitHub Pages subpath deploys).
  const literalPattern = /(["'`])(\/(?:Images|Svgs|videos)\/[^"'`\n]+?)\1/g
  const templateBasePattern = /\$\{[^}]*basePath[^}]*\}\/(?:Images|Svgs|videos)\//g
  // 400-char lookback covers prettier-wrapped multi-line calls with
  // inline comments between `assetPath(` and the literal.
  const wrappedInAssetPath = /assetPath\s*\([^)]*$/
  for (const file of files) {
    const rel = relative(ROOT, file)
    if (rel.includes('__tests__') || rel.startsWith('tests' + sep)) continue
    // The drift script itself contains the example patterns it scans for —
    // skip the assetPath helper so we don't flag ourselves.
    if (rel === join('src', 'lib', 'assetPath.ts')) continue
    const body = await readFile(file, 'utf8')

    literalPattern.lastIndex = 0
    let match
    while ((match = literalPattern.exec(body))) {
      if (insideComment(body, match.index)) continue
      const lookback = body.slice(Math.max(0, match.index - 400), match.index)
      if (wrappedInAssetPath.test(lookback)) continue
      errors.push(
        `${rel}:${lineAt(body, match.index)} references "${match[2]}" without assetPath(). ` +
          `Wrap in assetPath('${match[2]}') so it works on GitHub Pages subpaths.`
      )
    }

    templateBasePattern.lastIndex = 0
    while ((match = templateBasePattern.exec(body))) {
      if (insideComment(body, match.index)) continue
      errors.push(
        `${rel}:${lineAt(body, match.index)} hand-rolls basePath concatenation ("${match[0]}…"). ` +
          `Use assetPath('/Images/...') instead so the helper stays the single source of truth.`
      )
    }
  }
}

async function checkSecrets() {
  // Scan src/ AND public/ — anything under public/ is deployed verbatim,
  // so a token accidentally committed there leaks straight to the live site.
  const srcFiles = await walk(SRC_DIR, (n) =>
    /\.(tsx?|jsx?|json|md|yml|yaml|txt|webmanifest)$/.test(n)
  )
  const publicFiles = await walk(join(ROOT, 'public'), (n) =>
    /\.(tsx?|jsx?|json|md|yml|yaml|txt|webmanifest)$|^_headers$|^CNAME$/.test(n)
  )
  const files = [...srcFiles, ...publicFiles]
  // Add patterns sparingly — false positives are noisy.
  const secretPatterns = [
    {
      name: 'AWS access key',
      re: /\bAKIA[0-9A-Z]{16}\b/,
    },
    {
      name: 'Google API key',
      re: /\bAIza[0-9A-Za-z_\-]{35}\b/,
    },
    {
      name: 'GitHub personal access token',
      re: /\bghp_[A-Za-z0-9]{36,}\b/,
    },
    {
      name: 'GitHub fine-grained token',
      re: /\bgithub_pat_[A-Za-z0-9_]{82,}\b/,
    },
    {
      // Covers bot (xoxb), user (xoxp), app-level (xoxa), refresh (xoxr),
      // legacy (xoxs), and OAuth client-secret (xoxe) tokens.
      name: 'Slack token',
      re: /\bxox[abeprs]-[A-Za-z0-9-]{10,}\b/,
    },
    {
      name: 'Private key block',
      re: /-----BEGIN (?:RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----/,
    },
  ]
  for (const file of files) {
    const body = await readFile(file, 'utf8')
    for (const p of secretPatterns) {
      const m = body.match(p.re)
      if (m) {
        errors.push(
          `Possible ${p.name} committed in ${relative(ROOT, file)}. ` +
            `Move it to a .env file (gitignored) or GitHub Secrets and rotate the credential immediately.`
        )
      }
    }
  }
}

const PLACEHOLDER_HOST = 'ffcworkingsite1.org'

function hostnameOf(rawUrl) {
  if (!rawUrl) return null
  try {
    return new URL(rawUrl).hostname
  } catch {
    return null
  }
}

async function checkPlaceholderUrl() {
  // Trigger the scan if EITHER the CNAME or the siteConfig.url has been
  // updated away from the template default. The previous behavior — only
  // running when CNAME pointed to a custom domain — missed two real cases:
  // 1) Sites deploying only to github.io subpath (no CNAME) that still
  //    forgot to update security.txt or other public assets.
  // 2) Sites that updated siteConfig.url before touching CNAME.
  // The web manifest is now generated from siteConfig, so it doesn't need
  // a separate placeholder check — it inherits the URL automatically.
  const cnamePath = join(ROOT, 'public', 'CNAME')
  const cfgPath = join(ROOT, 'src', 'lib', 'site.config.ts')
  let customDomain = null
  let cfgUrl = null
  try {
    customDomain = (await readFile(cnamePath, 'utf8')).trim()
  } catch {
    /* no CNAME — OK, may be github.io-only */
  }
  try {
    const cfg = await readFile(cfgPath, 'utf8')
    const m = cfg.match(/url:\s*['"]([^'"]+)['"]/)
    cfgUrl = m ? m[1] : null
  } catch {
    /* config missing — handled elsewhere */
  }

  // Compare exact hostnames rather than substring-search — avoids the
  // CodeQL "incomplete URL substring sanitization" false positive and
  // also avoids matching `myffcworkingsite1.org.evil.com`-style strings.
  const cnameRebranded = customDomain && customDomain !== PLACEHOLDER_HOST
  const cfgHost = hostnameOf(cfgUrl)
  const cfgRebranded = cfgHost && cfgHost !== PLACEHOLDER_HOST
  if (!cnameRebranded && !cfgRebranded) return

  // Walk every text source under src/ and public/ (plus a small set of
  // well-known config files at the repo root) for the placeholder host.
  // The extra files below are functional metadata that ships real data (funding
  // links, citation URL, issue-template contact links) — not template-authoring
  // guides, which legitimately keep the placeholder as a "replace-me" example.
  const interestingExt = /\.(tsx?|jsx?|md|mdx|txt|json|yml|yaml|webmanifest)$|^_headers$|^CNAME$/
  const roots = [join(ROOT, 'src'), join(ROOT, 'public')]
  const rootFiles = [
    'next.config.ts',
    'package.json',
    'README.md',
    'CITATION.cff',
    '.github/FUNDING.yml',
    '.github/ISSUE_TEMPLATE/config.yml',
  ]
  const candidates = []
  for (const root of roots) {
    candidates.push(...(await walk(root, (n) => interestingExt.test(n))))
  }
  for (const name of rootFiles) {
    candidates.push(join(ROOT, name))
  }
  const customRef = cnameRebranded ? customDomain : cfgUrl
  for (const full of candidates) {
    const rel = relative(ROOT, full)
    try {
      const body = await readFile(full, 'utf8')
      // lgtm [js/incomplete-url-substring-sanitization] -- intentional:
      // we are LOOKING FOR the placeholder host anywhere in the file body
      // (string content, comments, URLs alike). This is a drift warning, not
      // a security filter against malicious URLs.
      if (body.includes(PLACEHOLDER_HOST)) {
        const line = lineAt(body, body.indexOf(PLACEHOLDER_HOST))
        warnings.push(
          `${rel}:${line} still references the template placeholder ${PLACEHOLDER_HOST} ` +
            `(this site has rebranded to "${customRef}"). Update it.`
        )
      }
    } catch {
      /* file missing or unreadable — skip */
    }
  }
}

async function checkSiteConfigExists() {
  const cfgPath = join(ROOT, 'src', 'lib', 'site.config.ts')
  try {
    await stat(cfgPath)
  } catch {
    errors.push('src/lib/site.config.ts is missing. Restore it from the template.')
  }
}

// What actually protects an FFC site, and what only looks like it does:
//
//   public/_headers is INERT on the stack FFC deploys. It is a Cloudflare
//   Pages / Netlify *build* feature; FFC sites are a GitHub Pages origin
//   behind the Cloudflare *proxy*, and neither of those reads the file.
//   Measured on the wire, not inferred: FFC-Cloudflare-Automation#884.
//   It is kept for forward-compatibility with a future Cloudflare Pages
//   deploy, so its CSP is still worth keeping in sync — but its presence is
//   not coverage, which is why its findings below are warnings, not errors.
//
//   The <meta http-equiv="Content-Security-Policy"> tag in layout.tsx is the
//   only security header an FFC site actually serves today. Its absence is an
//   error, and no finding about the inert file may mask it.
//
//   The other five headers (HSTS, X-Frame-Options, X-Content-Type-Options,
//   Referrer-Policy, Permissions-Policy) cannot be set from a static export at
//   all — <meta http-equiv> is ignored for them. They need a response-header
//   mechanism on the zone (Cloudflare Transform Rule); fleet posture is
//   measured by FFC-Cloudflare-Automation#894.
//
// CSP directives that are honored in <meta http-equiv> AND in HTTP headers.
// We diff each of these between public/_headers and src/app/layout.tsx so
// the two stay in lockstep on third-party origins.
// Includes the security-floor directives (default-src, object-src, base-uri)
// alongside the third-party allowlists — a one-sided tightening of object-src
// or base-uri would silently degrade one host while leaving the other safe.
const SYNCED_CSP_DIRECTIVES = [
  'default-src',
  'script-src',
  'style-src',
  'img-src',
  'font-src',
  'connect-src',
  'frame-src',
  'media-src',
  'form-action',
  'object-src',
  'base-uri',
]

function extractCspDirectives(policy) {
  const out = new Map()
  if (!policy) return out
  for (const part of policy.split(';')) {
    const trimmed = part.trim()
    if (!trimmed) continue
    const [name, ...sources] = trimmed.split(/\s+/)
    out.set(name, new Set(sources))
  }
  return out
}

// Returned when a file exists but could not be read. Distinct from null
// ("absent"), because the two call for opposite responses: absent means restore
// it, unreadable means the file is already there and something else is wrong.
// Collapsing them tells the reader to restore a file they already have — and
// since the _headers finding is only a warning, it would let the run pass on a
// filesystem error.
const UNREADABLE = Symbol('unreadable')

async function readIfExists(path) {
  try {
    return await readFile(path, 'utf8')
  } catch (err) {
    if (err.code === 'ENOENT') return null
    // Normalise to forward slashes. `relative()` returns platform separators,
    // so on Windows this message alone would spell the file `public\_headers`
    // while every hard-coded mention in this script — and in the tests — uses a
    // forward slash. One run would name one file two ways.
    const rel = relative(ROOT, path).split(sep).join('/')
    errors.push(
      `Could not read ${rel} (${err.code || err.message}). ` +
        `The file is present but unreadable — this is not the same as it being absent, ` +
        `so fix the read error rather than restoring the file from the template.`
    )
    return UNREADABLE
  }
}

async function checkCspSync() {
  // Read both surfaces up front and report on each independently. Returning
  // early on a finding about the inert _headers file would suppress the finding
  // about the layout CSP meta tag — the only control that is actually served —
  // so a site with no CSP at all would be told only about a file that does
  // nothing. Measured against the shipped code before this fix: deleting BOTH
  // reported only "public/_headers is missing".
  const headersRaw = await readIfExists(join(ROOT, 'public', '_headers'))
  const layoutRaw = await readIfExists(join(ROOT, 'src', 'app', 'layout.tsx'))

  // Only layout.tsx can end the check early, because the live CSP lives in it
  // and there is nothing left to assert without it. An unreadable _headers must
  // NOT end it: readIfExists has already recorded that read failure as its own
  // error, and stopping here would suppress the layout finding — the same
  // masking bug this function was rewritten to remove, wearing a fourth costume.
  if (layoutRaw === UNREADABLE) return // error already recorded by readIfExists
  if (!layoutRaw) {
    errors.push('src/app/layout.tsx is missing. Restore the file from the template.')
    return
  }
  const layoutBody = layoutRaw

  // Unreadable and absent are both "no forward-compatible copy to compare
  // against", but only absent earns the warning — an unreadable file is already
  // reported with its real cause, and calling it missing would be a wrong
  // diagnosis on top of a correct one.
  const headersBody = headersRaw === UNREADABLE ? null : headersRaw
  if (headersRaw !== UNREADABLE && !headersBody) {
    warnings.push(
      'public/_headers is missing. Neither GitHub Pages nor the Cloudflare proxy in front of it ' +
        'reads this file, so it is inert on FFC deploys and nothing is served differently ' +
        'today — restore it from the template only to stay forward-compatible with a Cloudflare ' +
        'Pages deploy.'
    )
  }
  const headersMatch = headersBody ? headersBody.match(/Content-Security-Policy:\s*([^\n]+)/) : null
  // Tolerate single or double quotes around the content attribute and
  // multi-line JSX formatting. The CSP itself contains nested quotes
  // (e.g. 'self', 'unsafe-inline') so we match the OUTER delimiter
  // exactly and accept either flavor.
  const layoutMatch =
    layoutBody.match(/httpEquiv=["']Content-Security-Policy["'][\s\S]*?content="([^"]+)"/) ||
    layoutBody.match(/httpEquiv=["']Content-Security-Policy["'][\s\S]*?content='([^']+)'/) ||
    layoutBody.match(/httpEquiv=["']Content-Security-Policy["'][\s\S]*?content=\{`([^`]+)`\}/)
  if (headersBody && !headersMatch) {
    warnings.push(
      'public/_headers has no Content-Security-Policy directive. This changes nothing that is ' +
        'served today (the file is inert on FFC deploys); add one to keep the forward-compatible ' +
        'copy aligned with the layout.tsx meta tag.'
    )
  }
  if (!layoutMatch) {
    errors.push(
      'src/app/layout.tsx has no <meta http-equiv="Content-Security-Policy"> tag. This is the ' +
        'ONLY security header an FFC site actually serves — without it the site has no CSP at ' +
        'all, whatever public/_headers contains.'
    )
  }
  if (!headersMatch || !layoutMatch) return

  const headersCsp = extractCspDirectives(headersMatch[1])
  const layoutCsp = extractCspDirectives(layoutMatch[1])

  for (const directive of SYNCED_CSP_DIRECTIVES) {
    const hSet = headersCsp.get(directive) || new Set()
    const lSet = layoutCsp.get(directive) || new Set()
    const onlyInHeaders = [...hSet].filter((s) => !lSet.has(s))
    const onlyInLayout = [...lSet].filter((s) => !hSet.has(s))
    if (onlyInHeaders.length || onlyInLayout.length) {
      const detail = []
      if (onlyInHeaders.length) detail.push(`only in _headers: ${onlyInHeaders.join(' ')}`)
      if (onlyInLayout.length) detail.push(`only in layout.tsx: ${onlyInLayout.join(' ')}`)
      errors.push(
        `CSP "${directive}" drifted between public/_headers and src/app/layout.tsx — ${detail.join(' / ')}. ` +
          `The layout.tsx tag alone decides what loads today; _headers is the forward-compatible ` +
          `copy. A drift means one was edited and the other was not, so whichever is behind is ` +
          `wrong — check which, then update both files together.`
      )
    }
  }
}

async function checkSiteConfigUrl() {
  const cfgPath = join(ROOT, 'src', 'lib', 'site.config.ts')
  let cfg
  try {
    cfg = await readFile(cfgPath, 'utf8')
  } catch {
    return // missing config handled in checkSiteConfigExists
  }
  const m = cfg.match(/url:\s*['"]([^'"]+)['"]/)
  if (!m) return
  const raw = m[1]
  if (!raw.startsWith('https://')) {
    errors.push(
      `src/lib/site.config.ts: siteConfig.url "${raw}" must start with "https://". ` +
        `metadataBase = new URL(siteConfig.url) will throw at build time otherwise.`
    )
  }
  if (raw.endsWith('/')) {
    errors.push(
      `src/lib/site.config.ts: siteConfig.url "${raw}" must not end with "/". ` +
        `The siteUrl helper assumes no trailing slash; OG/Twitter card URLs will be malformed.`
    )
  }
  try {
    const u = new URL(raw)
    if (u.pathname !== '/' && u.pathname !== '') {
      errors.push(
        `src/lib/site.config.ts: siteConfig.url "${raw}" should be the bare origin (no path). ` +
          `Move any path component into the helpers that consume it.`
      )
    }
  } catch {
    errors.push(`src/lib/site.config.ts: siteConfig.url "${raw}" is not a parseable URL.`)
  }
}

async function checkSecurityTxtSync() {
  const wellKnownPath = join(ROOT, 'public', '.well-known', 'security.txt')
  const rootPath = join(ROOT, 'public', 'security.txt')
  let wellKnownBody, rootBody
  try {
    wellKnownBody = await readFile(wellKnownPath, 'utf8')
  } catch {
    errors.push('public/.well-known/security.txt is missing. Restore it from the template.')
    return
  }
  try {
    rootBody = await readFile(rootPath, 'utf8')
  } catch {
    errors.push(
      'public/security.txt is missing. It is required as a root-path fallback ' +
        'because GitHub Pages does not serve files in dot-prefixed directories.'
    )
    return
  }
  // Compare everything from the first non-comment, non-blank line onward.
  // The two files share the same body but have different header comments.
  function payload(body) {
    return body
      .split('\n')
      .filter((line) => !line.startsWith('#') && line.trim() !== '')
      .join('\n')
      .trim()
  }
  if (payload(wellKnownBody) !== payload(rootBody)) {
    errors.push(
      'public/security.txt and public/.well-known/security.txt have drifted. ' +
        'They must serve identical Contact/Expires/Canonical/Policy/Acknowledgments lines ' +
        'so RFC 9116 clients see the same data regardless of which path they hit.'
    )
  }
}

// The template's own identity. A child site is considered "rebranded" once
// siteConfig.name has been changed away from this default, at which point any
// leftover FFC identity in rendered pages is a real drift bug. On the template
// itself (name unchanged) this gate stays dormant, so it never fails template PRs.
const TEMPLATE_ORG_NAME = 'Free For Charity'

// Patterns that identify the Free For Charity organization specifically.
// Safe to hard-fail on once a site has rebranded — none has a legitimate use in
// a child site's own rendered pages. FFC references a child legitimately keeps
// (e.g. a parent-org credit) live in src/lib/site.config.ts via siteConfig, not
// as literals in src/app or src/components, so they are out of this scan's scope.
const FFC_IDENTITY_PATTERNS = [
  { re: /Free For Charity|Free for Charity/, label: 'the template org name "Free For Charity"' },
  { re: /freeforcharity\.org/i, label: 'a freeforcharity.org URL' },
  { re: /46-?2471893/, label: "Free For Charity's EIN (46-2471893)" },
  // FFC's Candid profile: its organization id (the seal widget and profile
  // link), the pkId of its shareable link, and its direct GuideStar link. A
  // fork that keeps any of these shows FFC's transparency seal as its own.
  {
    re: /candid\.org\/profile\/9326392\b|transparency-seal\/9326392\b|TransparencySeal\/9326392\b|7232730a-03b5-467f-a82c-443dcd2122ed|bbbe173a-87b9-4af9-a8a2-cae255a95742/i,
    label: "Free For Charity's Candid seal or profile link",
  },
  { re: /520[\s.-]?222[\s.-]?8104/, label: "Free For Charity's phone number (520-222-8104)" },
  { re: /[A-Za-z0-9._%+-]+@freeforcharity\.org/i, label: 'a @freeforcharity.org email address' },
]

// A child site that customizes its footer with a hardcoded "Built with Free For
// Charity" platform credit may keep it. Allow ONLY those specific lines (the
// credit text and the exact attribution href) so any other freeforcharity.org
// URL — or an EIN, phone, or email — is still flagged even inside the footer.
// The retired FFC donation-policy label is tolerated separately, as a
// transitional warning (see RETIRED_FFC_DONATION_POLICY_LABEL).
function isAllowedIdentityLine(relPath, line) {
  const normalized = relPath.split(sep).join('/')
  if (normalized !== 'src/components/footer/index.tsx') return false
  return (
    /Built with Free For Charity/.test(line) ||
    /href="https:\/\/freeforcharity\.org"/i.test(line) ||
    RETIRED_FFC_DONATION_POLICY_LABEL.test(line)
  )
}

// siteConfig.supportedBy intentionally keeps Free For Charity's name and URL
// forever: it is the permanent "Supported by" attribution required by the FFC
// footer standard, not leftover branding. Blank exactly that block (preserving
// newlines so reported line numbers stay accurate) before the identity scan,
// so every OTHER FFC reference in site.config.ts is still flagged.
function withoutSupportedByBlock(relPath, body) {
  const normalized = relPath.split(sep).join('/')
  if (normalized !== 'src/lib/site.config.ts') return body
  return body.replace(/supportedBy:\s*\{[^}]*\}/g, (block) => block.replace(/[^\n]/g, ' '))
}

// TRANSITIONAL — remove once no FFC-EX site carries the retired page.
//
// The FFC footer standard used to publish two donation policies on every site:
// the charity's own and a "Free For Charity Donation Policy" page under FFC's
// name. It now publishes ONE, the charity's own, so the template no longer
// ships that page or its footer link. Sites made before the change still have
// both, and this checker reaches them by copy. Treating that FFC-branded page
// and label as leftover identity would turn every such site's CI red the
// moment it took this file, before anyone had removed the page — so they stay
// out of the identity scan (exact path / footer label only; the same text
// anywhere else, including the charity's own /donation-policy, is still an
// error) and `retiredDonationPolicyFindings` reports them as warnings instead.
const RETIRED_FFC_DONATION_POLICY_PAGE = 'src/app/free-for-charity-donation-policy/page.tsx'
const RETIRED_FFC_DONATION_POLICY_LABEL = /Free For Charity Donation Policy/
const RETIRED_FFC_DONATION_POLICY_HREF = /\/free-for-charity-donation-policy\b/

/**
 * Pure detector, exported for tests: every line in `files` that still carries
 * Free For Charity's identity once the site is named `name`. Dormant (returns
 * nothing) while `name` is still the template's own.
 *
 * @param {{path: string, body: string}[]} files repo-relative paths, any separator
 * @param {string | null} name siteConfig.name
 * @returns {{path: string, line: number, label: string}[]}
 */
export function brandIdentityFindings(files, name) {
  if (!name || name === TEMPLATE_ORG_NAME) return []
  const findings = []
  for (const { path, body } of files) {
    const rel = path.split(sep).join('/').split('\\').join('/')
    if (rel === RETIRED_FFC_DONATION_POLICY_PAGE) continue
    const lines = withoutSupportedByBlock(rel, body).split('\n')
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i]
      if (isAllowedIdentityLine(rel, line)) continue
      for (const p of FFC_IDENTITY_PATTERNS) {
        if (p.re.test(line)) findings.push({ path: rel, line: i + 1, label: p.label })
      }
    }
  }
  return findings
}

/**
 * The value of the first quoted `name:` in site.config.ts (the type
 * declaration's `name: string` is unquoted, so it never matches). Exported for
 * tests. Reads a whole single- or double-quoted string, escapes included, so a
 * name that contains the other quote character — "St. Mary's Shelter" — is
 * read in full rather than cut off at the apostrophe.
 *
 * @param {string} source
 * @returns {string | null}
 */
export function siteNameFromConfig(source) {
  const m = source.match(/\bname:\s*(?:'((?:\\.|[^'\\\n])*)'|"((?:\\.|[^"\\\n])*)")/)
  if (!m) return null
  const raw = m[1] ?? m[2]
  return raw.replace(/\\(.)/g, '$1')
}

async function checkBrandIdentity() {
  const cfgPath = join(SRC_DIR, 'lib', 'site.config.ts')
  let name = null
  try {
    name = siteNameFromConfig(await readFile(cfgPath, 'utf8'))
  } catch {
    return // missing config handled in checkSiteConfigExists
  }
  // Dormant on the upstream template itself: FFC identity is correct there.
  if (!name || name === TEMPLATE_ORG_NAME) return

  // Scan the whole src/ tree (app, components, lib, data) — leftover FFC
  // identity in config or data modules is just as wrong as in a page.
  const paths = await walk(SRC_DIR, (n) => /\.(tsx?|jsx?)$/.test(n))
  const files = []
  for (const full of paths) {
    try {
      files.push({ path: relative(ROOT, full), body: await readFile(full, 'utf8') })
    } catch {
      continue
    }
  }
  for (const f of brandIdentityFindings(files, name)) {
    errors.push(
      `${f.path}:${f.line} still references ${f.label} after this site rebranded to "${name}". ` +
        `Replace it with the new organization's details.`
    )
  }
}

/**
 * Pure detector, exported for tests: the retired second donation policy, as
 * warnings. Reports the page itself and every line that links to it, whatever
 * the site is named (the template must not carry it either).
 *
 * @param {{path: string, body: string}[]} files repo-relative paths, any separator
 * @returns {{path: string, line: number, message: string}[]}
 */
export function retiredDonationPolicyFindings(files) {
  const findings = []
  for (const { path, body } of files) {
    const rel = path.split(sep).join('/').split('\\').join('/')
    if (rel === RETIRED_FFC_DONATION_POLICY_PAGE) {
      findings.push({
        path: rel,
        line: 1,
        message:
          'is the retired "Free For Charity Donation Policy" page. The FFC footer standard is ' +
          "one donation policy per site, the charity's own: fold anything still needed into " +
          'src/app/donation-policy/page.tsx, then delete this page and its sitemap entry.',
      })
      continue
    }
    const lines = body.split('\n')
    for (let i = 0; i < lines.length; i++) {
      if (RETIRED_FFC_DONATION_POLICY_HREF.test(lines[i])) {
        findings.push({
          path: rel,
          line: i + 1,
          message:
            'links the retired /free-for-charity-donation-policy page. Remove the link; the ' +
            "footer's one donation policy is /donation-policy.",
        })
      }
    }
  }
  return findings
}

async function checkRetiredDonationPolicy() {
  const paths = await walk(SRC_DIR, (n) => /\.(tsx?|jsx?)$/.test(n))
  const files = []
  for (const full of paths) {
    try {
      files.push({ path: relative(ROOT, full), body: await readFile(full, 'utf8') })
    } catch {
      continue
    }
  }
  for (const f of retiredDonationPolicyFindings(files)) {
    warnings.push(`${f.path}:${f.line} ${f.message}`)
  }
}

// Next config filenames actions/configure-pages CANNOT read. The action only
// understands next.config.js / .mjs; given anything else it logs "Using default
// blank configuration" and WRITES its own next.config.js holding just
// {output, basePath, images.unoptimized}. Next prefers .js over .ts, so the
// repo's real config is discarded on every deploy — measured on
// Footer_Only_Template, where removing the input alone flipped
// /privacy-policy/ from 404 to 200 (FFC-Cloudflare-Automation#880).
const UNREADABLE_NEXT_CONFIG = /^next\.config\.(ts|mts|cts)$/
// The two the action does read. `.cjs` is deliberately absent: the action looks
// for .js/.mjs, so a .cjs alongside a .ts still ends in a generated config.
const READABLE_NEXT_CONFIG = /^next\.config\.(js|mjs)$/
const NEXT_CONFIG_FILE = /^next\.config\./

// Matches the input as a YAML mapping key, quoted or not, with or without a
// trailing comment. Anchored to the start of the line's content (after
// indentation and an optional list dash), so a line that merely *mentions* the
// input inside a `#` comment cannot match — a comment line's first non-space
// character is `#`. That distinction matters: the fix for this defect is a
// comment block explaining why the input is deliberately absent.
const STATIC_SITE_GENERATOR_NEXT = /^(?:-\s*)?static_site_generator\s*:\s*(['"]?)next\1\s*(?:#.*)?$/

/**
 * Pure detector, exported for tests: given the repo's workflow files and the
 * `next.config.*` filenames present at its root, report every workflow line
 * that actively sets `static_site_generator: next` while the Next config is
 * one the action cannot read.
 *
 * @param {{path: string, body: string}[]} workflows
 * @param {string[]} nextConfigFilenames
 * @returns {{path: string, line: number, message: string}[]}
 */
export function pagesConfigDiscardFindings(workflows, nextConfigFilenames) {
  const unreadable = nextConfigFilenames.filter((n) => UNREADABLE_NEXT_CONFIG.test(n))
  if (unreadable.length === 0) return []
  // A readable config sitting alongside changes the mechanism: the action edits
  // that file rather than generating one, and Next prefers it over the .ts with
  // or without this input. The .ts is dead there for a different reason — a real
  // problem, but not one this rule owns or that removing the input would fix.
  // Failing CI with a diagnosis that does not apply is worse than staying quiet.
  if (nextConfigFilenames.some((n) => READABLE_NEXT_CONFIG.test(n))) return []
  const findings = []
  for (const { path, body } of workflows) {
    const lines = body.split('\n')
    for (let i = 0; i < lines.length; i++) {
      if (!STATIC_SITE_GENERATOR_NEXT.test(lines[i].trim())) continue
      findings.push({
        path,
        line: i + 1,
        message:
          `${path}:${i + 1} sets "static_site_generator: next" (the actions/configure-pages input) ` +
          `while this repo's Next config is ${unreadable.join(', ')} — which that action cannot ` +
          `read. It writes its own next.config.js and Next prefers it, silently discarding every ` +
          `setting in ${unreadable[0]} on each deploy. Remove the input and let the workflow's own ` +
          `basePath step decide: public/CNAME when present, otherwise the repo name. Confirm that ` +
          `value matches the repo's actual Pages binding first — a stale CNAME with no binding ` +
          `builds root-relative assets for a subpath deploy, and every one of them 404s. ` +
          `See FreeForCharity/FFC-Cloudflare-Automation#880.`,
      })
    }
  }
  return findings
}

async function checkPagesConfigDiscard() {
  let rootEntries
  try {
    rootEntries = await readdir(ROOT, { withFileTypes: true })
  } catch {
    return
  }
  const nextConfigFilenames = rootEntries
    .filter((e) => e.isFile() && NEXT_CONFIG_FILE.test(e.name))
    .map((e) => e.name)

  const workflowDir = join(ROOT, '.github', 'workflows')
  let workflowEntries
  try {
    workflowEntries = await readdir(workflowDir, { withFileTypes: true })
  } catch {
    return // no workflows (e.g. a fresh scaffold) — nothing to check
  }
  const workflows = []
  for (const entry of workflowEntries) {
    // Only live workflows: GitHub runs .yml/.yaml here, so a .bak or .disabled
    // copy cannot discard anything and is not this check's business.
    if (!entry.isFile() || !/\.ya?ml$/.test(entry.name)) continue
    workflows.push({
      path: `.github/workflows/${entry.name}`,
      body: await readFile(join(workflowDir, entry.name), 'utf8'),
    })
  }

  for (const finding of pagesConfigDiscardFindings(workflows, nextConfigFilenames)) {
    errors.push(finding.message)
  }
}

// A module specifier for next/font/google (or a subpath of it) in an import,
// dynamic import, re-export or require. Anchored on the quoted specifier after
// `from` / `import` / `require`, so prose that merely names the module — the
// comment in src/lib/fonts.ts explaining why it is banned — cannot match.
// Block comments may sit before the specifier, as webpack magic comments do:
// import(/* webpackPrefetch: true */ 'next/font/google').
const NEXT_FONT_GOOGLE =
  /\b(?:from|import|require)\s*\(?\s*(?:\/\*[^*]*\*+(?:[^/*][^*]*\*+)*\/\s*)*(['"])next\/font\/google(?:\/[^'"]*)?\1/g
// Google's font CSS and font-file hosts: a hand-written <link>, @import or
// url() to either is the same build/runtime dependency by another route.
const GOOGLE_FONT_HOST = /\bfonts\.(?:googleapis|gstatic)\.com\b/g

// Where the comments are in `body`, from one left-to-right scan that also
// tracks strings and CSS `url(...)`: a `//` or `/*` inside a string or url() is
// not a comment, and a quote inside a comment is not a string. Plain CSS has no
// `//` comments. '...' and "..." strings end at a line break, as in JS, so a
// stray apostrophe in JSX text cannot swallow the rest of the file. Regex
// literals are not modelled.
function commentSpans(body, isCss) {
  const spans = []
  let i = 0
  while (i < body.length) {
    const ch = body[i]
    if (ch === '"' || ch === "'" || ch === '`') {
      i++
      while (i < body.length && body[i] !== ch && (ch === '`' || body[i] !== '\n')) {
        i += body[i] === '\\' ? 2 : 1
      }
      i++
    } else if (/^url\(/i.test(body.slice(i, i + 4))) {
      const end = body.indexOf(')', i)
      i = end === -1 ? body.length : end + 1
    } else if (ch === '/' && body[i + 1] === '*') {
      const end = body.indexOf('*/', i + 2)
      const stop = end === -1 ? body.length : end + 2
      spans.push([i, stop])
      i = stop
    } else if (!isCss && ch === '/' && body[i + 1] === '/') {
      const end = body.indexOf('\n', i)
      const stop = end === -1 ? body.length : end
      spans.push([i, stop])
      i = stop
    } else i++
  }
  return spans
}

const inSpans = (spans, index) => spans.some(([start, stop]) => index >= start && index < stop)

/**
 * Pure detector, exported for tests: every place in `files` that loads fonts
 * from Google — a `next/font/google` import (fetched from Google during
 * `next build`, which fails the build whenever that fetch does; see
 * FreeForCharity/FFC-IN-Footer_Only_Template#163) or a reference to
 * fonts.googleapis.com / fonts.gstatic.com. Matches inside comments are
 * ignored. Self-host with `next/font/local` instead (see src/lib/fonts.ts).
 *
 * @param {{path: string, body: string}[]} files repo-relative paths
 * @returns {{path: string, line: number, label: string}[]}
 */
export function googleFontFindings(files) {
  const findings = []
  for (const { path, body } of files) {
    const rel = path.split(sep).join('/').split('\\').join('/')
    const isCss = /\.css$/i.test(rel)
    const spans = commentSpans(body, isCss)
    for (const [re, label] of [
      [NEXT_FONT_GOOGLE, 'a next/font/google import'],
      [GOOGLE_FONT_HOST, 'a Google Fonts URL'],
    ]) {
      re.lastIndex = 0
      let m
      while ((m = re.exec(body))) {
        if (inSpans(spans, m.index)) continue
        findings.push({ path: rel, line: lineAt(body, m.index), label })
      }
    }
  }
  return findings
}

async function checkNoGoogleFonts() {
  const paths = await walk(SRC_DIR, (n) => /\.(tsx?|jsx?|mjs|cjs|css)$/.test(n))
  const files = []
  for (const full of paths) {
    try {
      files.push({ path: relative(ROOT, full), body: await readFile(full, 'utf8') })
    } catch {
      continue
    }
  }
  for (const f of googleFontFindings(files)) {
    errors.push(
      `${f.path}:${f.line} uses ${f.label}. Builds must not depend on Google: self-host the ` +
        `font with next/font/local (woff2 files under src/app/fonts/) as src/lib/fonts.ts does. ` +
        `See FreeForCharity/FFC-IN-Footer_Only_Template#163.`
    )
  }
}

// text-[14px] / md:leading-[24px] / text-[14.5px]. Not text-[#fff] or
// text-[length:var(--x)], which are not pixel sizes.
const PX_TEXT_SIZE = /\b(text|leading)-\[(\d+(?:\.\d+)?)px\]/g

/**
 * Pure detector, exported for tests: every Tailwind font-size or line-height
 * class written in px, with the rem value to use instead (px / 16).
 *
 * @param {{path: string, body: string}[]} files repo-relative paths
 * @returns {{path: string, line: number, cls: string, fix: string}[]}
 */
export function pxTextSizeFindings(files) {
  const findings = []
  for (const { path, body } of files) {
    const rel = path.split(sep).join('/').split('\\').join('/')
    const spans = commentSpans(body, false)
    PX_TEXT_SIZE.lastIndex = 0
    let m
    while ((m = PX_TEXT_SIZE.exec(body))) {
      if (inSpans(spans, m.index)) continue
      const rem = +(Number(m[2]) / 16).toFixed(4)
      findings.push({
        path: rel,
        line: lineAt(body, m.index),
        cls: m[0],
        fix: `${m[1]}-[${rem}rem]`,
      })
    }
  }
  return findings
}

async function checkPxTextSizes() {
  const paths = await walk(SRC_DIR, (n) => /\.(tsx?|jsx?)$/.test(n))
  const files = []
  for (const full of paths) {
    try {
      files.push({ path: relative(ROOT, full), body: await readFile(full, 'utf8') })
    } catch {
      continue
    }
  }
  for (const f of pxTextSizeFindings(files)) {
    warnings.push(
      `${f.path}:${f.line} sizes text in px (${f.cls}). Use ${f.fix} so the text follows ` +
        `the visitor's OS text-size setting (<meta name="text-scale"> only scales rem/em).`
    )
  }
}

async function main() {
  await checkSiteConfigExists()
  await checkSiteConfigUrl()
  await checkKebabCaseRoutes()
  await checkAssetPathUsage()
  await checkSecrets()
  await checkPlaceholderUrl()
  await checkBrandIdentity()
  await checkRetiredDonationPolicy()
  await checkCspSync()
  await checkSecurityTxtSync()
  await checkPagesConfigDiscard()
  await checkNoGoogleFonts()
  await checkPxTextSizes()

  if (warnings.length) {
    console.warn('\n⚠️  Drift warnings:')
    for (const w of warnings) console.warn('  - ' + w)
  }
  if (errors.length) {
    console.error('\n❌ Drift errors:')
    for (const e of errors) console.error('  - ' + e)
    console.error(
      '\nThese violate FFC best practices. Fix them or open an issue if you believe one is a false positive.'
    )
    process.exit(1)
  }

  console.log(
    warnings.length
      ? `\n✅ No drift errors (${warnings.length} warning${warnings.length === 1 ? '' : 's'}).`
      : '\n✅ No drift detected. Repo aligned with FFC best practices.'
  )
}

// Only run the checks when executed directly, so a test can import the pure
// detector above without the whole suite firing — and exiting — on import.
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await main()
}
