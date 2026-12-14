import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'fs'
import { createRequire } from 'module'
import { tmpdir } from 'os'
import path from 'path'

const requireScript = createRequire(path.join(process.cwd(), 'package.json'))
const { readSiteKind, isTemplateOnlyCheck } = requireScript('./scripts/smoke-site-kind.cjs')

describe('smoke site kind', () => {
  let root: string
  beforeEach(() => {
    root = mkdtempSync(path.join(tmpdir(), 'site-kind-'))
  })
  afterEach(() => rmSync(root, { recursive: true, force: true }))

  const config = (body: string) => {
    mkdirSync(path.join(root, '.github'), { recursive: true })
    writeFileSync(path.join(root, '.github', 'smoke.config.json'), body)
  }

  it('treats a plain template repo as a template', () => {
    expect(readSiteKind(root)).toBe('template')
  })
  it('treats a repo with parked template routes as a faithful copy', () => {
    mkdirSync(path.join(root, '_disabled_template_routes'))
    expect(readSiteKind(root)).toBe('faithful-copy')
  })
  it('honours an explicit siteKind in .github/smoke.config.json', () => {
    config('{"siteKind": "Faithful-Copy", "donationScope": "charity"}')
    expect(readSiteKind(root)).toBe('faithful-copy')
  })
  it('lets an explicit "template" override the copy marker', () => {
    mkdirSync(path.join(root, '_disabled_template_routes'))
    config('{"siteKind": "template"}')
    expect(readSiteKind(root)).toBe('template')
  })
  it.each(['{"siteKind": "wordpress"}', '{"donationScope": "none"}', 'not json', '[]', 'null'])(
    'falls back to the marker for an unusable config: %s',
    (body) => {
      config(body)
      expect(readSiteKind(root)).toBe('template')
    }
  )

  it.each([
    'home has Content-Security-Policy <meta>',
    'home has <meta name="theme-color">',
    'home has Open Graph title',
    'home has Twitter card meta',
    'home has <link rel="manifest">',
    'home advertises strict referrer policy',
    'linked manifest served at /manifest.webmanifest',
    'manifest served at /manifest.webmanifest or /site.webmanifest',
    'manifest has icons[]',
  ])('marks a template-only head check: %s', (name) => {
    expect(isTemplateOnlyCheck(name)).toBe(true)
  })
  it.each([
    'home page returns 200',
    'home renders footer',
    'home renders footer policy links',
    '/privacy-policy returns 200',
    'robots.txt references Sitemap:',
    'sitemap.xml has <urlset>',
    'security.txt has Contact:',
    'security.txt Expires is in the future',
    '/favicon.ico',
    '404 fallback route reachable',
  ])('keeps every other check a hard failure: %s', (name) => {
    expect(isTemplateOnlyCheck(name)).toBe(false)
  })
})
