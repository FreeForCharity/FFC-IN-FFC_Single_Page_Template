import { mailtoHref } from '@/lib/site.config'

/**
 * The contact form (src/components/home-page/ContactForm) has no server behind
 * it. It turns the visitor's answers into an email in the visitor's own email
 * app, and the visitor presses send there. Everything here is plain text work:
 * nothing is sent to a server and nothing is stored.
 */

/** Longest message the form accepts, in characters. */
export const MESSAGE_LIMIT = 1500

/**
 * Longest `mailto:` link the form opens. Windows passes links of up to about
 * 2,048 characters to an email app; a longer one can fail without a word.
 * Encoding makes text longer (a space is three characters, a letter outside the
 * English alphabet six or more), so a message within MESSAGE_LIMIT can still
 * pass this.
 */
export const MAILTO_LIMIT = 2000

export type EmailFormAnswers = {
  name: string
  reason: string
  message: string
}

export type EmailFormErrors = Partial<Record<keyof EmailFormAnswers, string>>

/** What is wrong with the answers, per field. Empty when they are complete. */
export function emailFormErrors(answers: EmailFormAnswers): EmailFormErrors {
  const errors: EmailFormErrors = {}
  const { length } = answers.message.trim()
  if (!answers.name.trim()) errors.name = 'Please enter your name.'
  if (!answers.reason.trim()) errors.reason = 'Please choose a reason.'
  if (length === 0) errors.message = 'Please write a message.'
  else if (length > MESSAGE_LIMIT) {
    errors.message = `Please shorten your message to ${MESSAGE_LIMIT.toLocaleString('en-US')} characters. It has ${length.toLocaleString('en-US')}.`
  }
  return errors
}

/** The body of the email: the message, signed with the visitor's name. */
function emailBody({ name, message }: EmailFormAnswers): string {
  return `${message.trim()}\n\n${name.trim()}`
}

/**
 * The `mailto:` link for the answers, with line breaks as %0D%0A (RFC 6068).
 * `complete` is false when the link would pass MAILTO_LIMIT: it then carries
 * only the address and the subject, and the visitor pastes the message.
 */
export function emailLink(answers: EmailFormAnswers): { href: string; complete: boolean } {
  const start = mailtoHref(answers.reason.trim())
  const body = emailBody(answers).replace(/\r\n|\r|\n/g, '\r\n')
  const href = `${start}&body=${encodeURIComponent(body)}`
  return href.length <= MAILTO_LIMIT ? { href, complete: true } : { href: start, complete: false }
}

/** The text the copy button copies, ready to paste into any email. */
export function emailText(answers: EmailFormAnswers): string {
  return `Subject: ${answers.reason.trim()}\n\n${emailBody(answers)}`
}

/** Opens the visitor's email app. */
export function openEmailApp(href: string): void {
  window.location.href = href
}
