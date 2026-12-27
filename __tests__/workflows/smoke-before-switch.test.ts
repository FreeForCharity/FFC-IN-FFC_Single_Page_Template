/**
 * What the post-deploy smoke says BEFORE a site gets its own domain.
 *
 * A preview (no custom domain yet) used to skip the footer, cookie and donation
 * rules without a word. A site first met them after its domain had moved: from
 * Dec 23 to 26 2026, 9 of 26 switches ended red that way, most of them on
 * healthy sites. A preview now checks the same rules and reports them as
 * warnings, and a live site still fails on them.
 *
 * These tests run the SHIPPED script text with a stand-in for the browser, so
 * they need no Chromium and no network.
 */
import { spawnSync } from 'child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'fs'
import { tmpdir } from 'os'
import { join } from 'path'

const ROOT = join(__dirname, '..', '..')
const workflow = readFileSync(
  join(ROOT, '.github', 'workflows', 'post-deploy-smoke.yml'),
  'utf8'
).replace(/\r\n/g, '\n')

/** Pull the browser script out of its heredoc and undo the YAML indentation. */
function extractVisual(): string {
  const match = workflow.match(/visual\.js <<'JS'\n([\s\S]*?)\n[ \t]*JS\n/)
  if (!match) throw new Error('Could not find the visual.js heredoc in post-deploy-smoke.yml')
  const lines = match[1].split('\n')
  const indent = Math.min(
    ...lines.filter((l) => l.trim().length > 0).map((l) => l.match(/^ */)![0].length)
  )
  return lines.map((l) => l.slice(indent)).join('\n')
}

const VISUAL = extractVisual()

interface Page {
  footer?: string[] | null
  cookie?: boolean
  donations?: { provider: string; kind: string; url: string; probe?: string }[]
  body?: string
  /** status, or a page's HTML, by path; anything not listed answers 404 */
  site?: Record<string, number | string>
}

const GOOD_FOOTER = ['/FFC-EX-example.org/privacy-policy/', '/FFC-EX-example.org/terms-of-service/']

/** Run the shipped script against a made-up page and return what it said. */
function smoke(mode: 'default' | 'apex', page: Page, env: Record<string, string> = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'smoke-visual-'))
  mkdirSync(join(dir, 'node_modules', 'playwright'), { recursive: true })
  mkdirSync(join(dir, 'artifacts'))
  mkdirSync(join(dir, 'scripts'))
  writeFileSync(
    join(dir, 'scripts', 'classify-donation-response.cjs'),
    readFileSync(join(ROOT, 'scripts', 'classify-donation-response.cjs'), 'utf8')
  )
  const footer = page.footer === undefined ? GOOD_FOOTER : page.footer
  // The script asks the page four things, in this order.
  const answers = [
    page.body ?? 'A charity that does good work in its own town. '.repeat(3),
    footer && { tag: 'footer', text: 'x', hrefs: footer },
    page.cookie === false ? null : { selector: '#cookie', text: 'cookie' },
    page.donations ?? [],
  ]
  writeFileSync(
    join(dir, 'node_modules', 'playwright', 'index.js'),
    `const answers = ${JSON.stringify(answers)};
     const site = ${JSON.stringify(page.site ?? {})};
     global.fetch = async (u) => {
       const { host, pathname } = new URL(u);
       const own = host === 'freeforcharity.github.io' ? (site[pathname] ?? 404) : 200;
       const html = typeof own === 'string' ? own : '';
       console.log('ASKED ' + u);
       return { status: html ? 200 : own, headers: new Headers(), text: async () => html };
     };
     const page = {
       setDefaultTimeout() {}, waitForTimeout: async () => {}, screenshot: async () => {},
       goto: async () => ({ status: () => 200 }), title: async () => 'Example',
       evaluate: async () => answers.shift(),
     };
     module.exports = { chromium: { launch: async () => ({
       newContext: async () => ({ newPage: async () => page }), close: async () => {},
     }) } };`
  )
  writeFileSync(join(dir, 'visual.js'), VISUAL)
  const summaryPath = join(dir, 'summary.md')
  const r = spawnSync('node', ['visual.js'], {
    cwd: dir,
    encoding: 'utf8',
    env: {
      PATH: process.env.PATH ?? '',
      NODE_ENV: 'test',
      URL: 'https://freeforcharity.github.io/FFC-EX-example.org/',
      SMOKE_MODE: mode,
      GITHUB_WORKSPACE: dir,
      GITHUB_STEP_SUMMARY: summaryPath,
      ...env,
    },
  })
  return {
    code: r.status,
    out: r.stdout + r.stderr,
    summary: existsSync(summaryPath) ? readFileSync(summaryPath, 'utf8') : '',
  }
}

const zeffy = { provider: 'zeffy', kind: 'link', url: 'https://www.zeffy.com/x' }

describe('a preview says what would fail once the domain moves', () => {
  const bare: Page = { footer: ['/about/'], cookie: false, donations: [] }

  it('warns about footer, cookie notice and donations, and still passes', () => {
    const r = smoke('default', bare)
    expect(r.code).toBe(0)
    expect(r.out).toContain('::warning::Before the switch: Footer missing required policy links')
    expect(r.out).toContain('::warning::Before the switch: No cookie-consent UI')
    expect(r.out).toContain('::warning::Before the switch: No donation capability detected')
    expect(r.summary).toContain('## Before this site gets its own domain')
    expect(r.summary.match(/^- /gm)).toHaveLength(3)
  })

  it('fails a live site on exactly the same findings', () => {
    const r = smoke('apex', bare)
    expect(r.code).toBe(1)
    expect(r.out.match(/::error::Compliance: /g)).toHaveLength(3)
    expect(r.out).not.toContain('Before the switch')
    expect(r.summary).toBe('')
  })

  it('treats a staging address as a preview, and nothing else that starts like one', () => {
    const r = smoke('apex', bare, { URL: 'https://staging.example.org/' })
    expect(r.code).toBe(0)
    expect(r.out).toContain('::warning::Before the switch: Footer missing')
    expect(smoke('apex', bare, { URL: 'https://stagingplays.example.org/' }).code).toBe(1)
  })

  it('names a missing footer without breaking the summary', () => {
    const r = smoke('default', { footer: null, donations: [zeffy] })
    expect(r.code).toBe(0)
    expect(r.summary).toContain('No &lt;footer> or')
  })

  it('says so when nothing stands in the way', () => {
    const r = smoke('default', { donations: [zeffy] })
    expect(r.code).toBe(0)
    expect(r.out).not.toContain('Before the switch')
    expect(r.summary).toContain('all pass the rules for a live site')
  })

  it('still fails a preview that shows an empty page, with no list of warnings', () => {
    const r = smoke('default', { ...bare, body: '' })
    expect(r.code).toBe(1)
    expect(r.out).toContain('likely blank page')
    expect(r.out).not.toContain('Before the switch')
  })

  it('says nothing for a site marked as a placeholder', () => {
    const r = smoke('default', bare, { SMOKE_PLACEHOLDER: 'true' })
    expect(r.code).toBe(0)
    expect(r.out).not.toContain('::warning::')
    expect(r.summary).toBe('')
  })
})

describe('gifts that come in a way the test cannot follow', () => {
  const page: Page = { site: { '/FFC-EX-example.org/donate/': 200 } }

  it('passes a live site whose page on how to give answers, with a warning', () => {
    const r = smoke('apex', page, { SMOKE_DONATION_SCOPE: 'manual' })
    expect(r.code).toBe(0)
    expect(r.out).toContain('::warning::Donations are declared "manual"')
  })

  it('fails a live site when that page is gone', () => {
    const env = { SMOKE_DONATION_SCOPE: 'manual', SMOKE_DONATION_PAGE: '/give/' }
    const r = smoke('apex', page, env)
    expect(r.code).toBe(1)
    expect(r.out).toContain(
      'answers 404: https://freeforcharity.github.io/FFC-EX-example.org/give/'
    )
  })
})

describe('a page counts as a way to give only when a gift can be made there', () => {
  const at = (path: string) => `/FFC-EX-example.org${path}`
  const sitemap = (...paths: string[]) =>
    paths.map((p) => `<loc>https://freeforcharity.github.io${at(p)}</loc>`).join('')
  const run = (path: string, html: string) =>
    smoke('default', { site: { [at('/sitemap.xml')]: sitemap(path), [at(path)]: html } })
  const NONE = 'No donation capability detected'

  it('does not count a cookie policy that links Zeffy help', () => {
    const r = run(
      '/cookie-policy/',
      '<a href="https://support.zeffy.com/legal-data-privacy-security">Zeffy</a>'
    )
    expect(r.out).toContain(NONE)
  })

  it('does not count the connection hints and security header in the page head', () => {
    const r = run(
      '/about/',
      `<meta content="frame-src https://www.zeffy.com; form-action https://www.paypal.com/donate" />
       <link rel="preconnect" href="https://www.zeffy.com/x" /><p>About us</p>`
    )
    expect(r.out).toContain(NONE)
  })

  it.each([
    ['its home page', 'https://givebutter.com/'],
    ['its privacy page', 'https://www.paypal.com/us/legalhub/privacy-full'],
  ])('does not count a link to a provider that is only %s', (_what, href) => {
    expect(run('/donate/', `<a href="${href}">Give</a>`).out).toContain(NONE)
  })

  it('looks at the donate page first on a site with many pages', () => {
    const posts = Array.from({ length: 60 }, (_, i) => `/post-${i}/`)
    const r = smoke('default', {
      site: {
        [at('/sitemap.xml')]: sitemap(...posts, '/donate/'),
        [at('/donate/')]: '<a href="https://donorbox.org/our-campaign">Give</a>',
      },
    })
    expect(r.out).not.toContain(NONE)
  })

  it('treats the same addresses on the home page the same way', () => {
    const url = 'https://support.zeffy.com/legal-data-privacy-security'
    const r = smoke('default', { donations: [{ provider: 'zeffy', kind: 'link', url }] })
    expect(r.out).toContain(NONE)
  })

  it.each([
    ['a link', '<a href="https://www.paypal.com/donate/?hosted_button_id=X&amp;y=1">Give</a>'],
    ['an embed', '<p><iframe src="https://donorbox.org/our-campaign"></iframe></p>'],
    ['a form', '<form action="https://www.paypal.com/cgi-bin/webscr"></form>'],
    ['a pop-up button', '<button zeffy-form-link="https://www.zeffy.com/embed/x">Give</button>'],
    ['a cause named legal aid', '<a href="https://www.zeffy.com/en-US/x/legal-aid">Give</a>'],
  ])('counts %s on another page', (_what, html) => {
    expect(run('/donate/', html).out).not.toContain(NONE)
  })
})

describe('a donate button that is a form', () => {
  /** The shipped function that lists donation surfaces, run on this document. */
  const surfaces = () => {
    const m = VISUAL.match(
      /page\.evaluate\((\(providers\) => \{[\s\S]*?\n\s*return out;\n\s*\}), PROVIDERS\)/
    )
    if (!m) throw new Error('Could not find the donation surface probe in visual.js')
    return new Function(`return (${m[1]})`)()([{ name: 'paypal', hosts: ['paypal.com'] }])
  }

  it("asks for the button itself, with the form's hidden fields", () => {
    document.body.innerHTML = `<form action="https://www.paypal.com/cgi-bin/webscr" method="post">
      <input type="hidden" name="cmd" value="_s-xclick" />
      <input type="hidden" name="hosted_button_id" value="EXAMPLE1" />
      <input type="image" name="submit" /></form>`
    expect(surfaces()).toEqual([
      {
        provider: 'paypal',
        kind: 'form',
        url: 'https://www.paypal.com/cgi-bin/webscr',
        probe: 'https://www.paypal.com/cgi-bin/webscr?cmd=_s-xclick&hosted_button_id=EXAMPLE1',
      },
    ])
  })

  it('sends that address, not the bare one', () => {
    const probe = 'https://www.paypal.com/cgi-bin/webscr?cmd=_s-xclick&hosted_button_id=EXAMPLE1'
    const url = 'https://www.paypal.com/cgi-bin/webscr'
    const r = smoke('apex', { donations: [{ provider: 'paypal', kind: 'form', url, probe }] })
    expect(r.code).toBe(0)
    expect(r.out).toContain(`ASKED ${probe}\n`)
  })
})
