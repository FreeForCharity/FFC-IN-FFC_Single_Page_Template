import {
  MAILTO_LIMIT,
  MESSAGE_LIMIT,
  emailFormErrors,
  emailLink,
  emailText,
  type EmailFormAnswers,
} from '@/lib/email-form'
import { siteConfig } from '@/lib/site.config'

const ADDRESS = 'hello@riverbend-pantry.example'

const answers = (overrides: Partial<EmailFormAnswers> = {}): EmailFormAnswers => ({
  name: 'Ana Test',
  reason: 'Offer to help',
  message: 'Hello',
  ...overrides,
})

/** What an email app reads from the link. */
function read(href: string) {
  const [address, query] = href.replace(/^mailto:/, '').split('?')
  const fields = query.split('&').map((pair) => pair.split('=').map(decodeURIComponent))
  return { address, fields }
}

describe('emailLink', () => {
  const original = siteConfig.contactEmail
  beforeEach(() => {
    siteConfig.contactEmail = ADDRESS
  })
  afterEach(() => {
    siteConfig.contactEmail = original
  })

  it('writes to the contact email with the reason as the subject and the message signed', () => {
    expect(emailLink(answers())).toEqual({
      href: `mailto:${ADDRESS}?subject=Offer%20to%20help&body=Hello%0D%0A%0D%0AAna%20Test`,
      complete: true,
    })
  })

  it('carries special characters through unchanged, and lets none add a field', () => {
    const message = 'Fish & chips? 100% #1 + "tea" = £5 é 日本 🎉 &cc=x@example.org'
    const { href } = emailLink(answers({ name: "O'Neil & Co", reason: 'Q&A?', message }))
    expect(read(href)).toEqual({
      address: ADDRESS,
      fields: [
        ['subject', 'Q&A?'],
        ['body', `${message}\r\n\r\nO'Neil & Co`],
      ],
    })
    // Email apps read a plus sign as it is, so a space must never become one.
    expect(href).not.toContain('+')
  })

  it.each([
    ['\n', 'Unix'],
    ['\r\n', 'Windows'],
    ['\r', 'old Mac'],
  ])('writes every line break (%j, %s) as %%0D%%0A', (lineBreak) => {
    const { href } = emailLink(answers({ message: ['One', 'Two', '', 'Four'].join(lineBreak) }))
    expect(href).toContain('body=One%0D%0ATwo%0D%0A%0D%0AFour%0D%0A%0D%0AAna%20Test')
  })

  it('leaves the message out of a link that would be too long to open', () => {
    // Within the message limit, but every letter takes nine characters encoded.
    const link = emailLink(answers({ message: '日'.repeat(MESSAGE_LIMIT) }))
    expect(link).toEqual({
      href: `mailto:${ADDRESS}?subject=Offer%20to%20help`,
      complete: false,
    })
  })

  it('never opens a link longer than the limit', () => {
    for (let length = 1; length <= MESSAGE_LIMIT; length += 1) {
      const { href } = emailLink(answers({ message: 'a b'.repeat(500).slice(0, length) }))
      expect(href.length).toBeLessThanOrEqual(MAILTO_LIMIT)
    }
  })
})

describe('emailText', () => {
  it('holds the subject, the whole message and the name', () => {
    expect(emailText(answers({ message: ' Line one\nLine two ' }))).toBe(
      'Subject: Offer to help\n\nLine one\nLine two\n\nAna Test'
    )
  })
})

describe('emailFormErrors', () => {
  it('finds nothing wrong with complete answers', () => {
    expect(emailFormErrors(answers())).toEqual({})
  })

  it('asks for every field that is empty or only spaces', () => {
    expect(Object.keys(emailFormErrors({ name: ' ', reason: '', message: '\n' }))).toEqual([
      'name',
      'reason',
      'message',
    ])
  })

  it('accepts a message at the limit and says how long one over it is', () => {
    expect(emailFormErrors(answers({ message: 'x'.repeat(MESSAGE_LIMIT) }))).toEqual({})
    expect(emailFormErrors(answers({ message: 'x'.repeat(MESSAGE_LIMIT + 1) })).message).toBe(
      'Please shorten your message to 1,500 characters. It has 1,501.'
    )
  })
})
