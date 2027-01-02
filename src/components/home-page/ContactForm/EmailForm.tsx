'use client'

import React, { useEffect, useId, useRef, useState } from 'react'
import {
  MESSAGE_LIMIT,
  emailFormErrors,
  emailLink,
  emailText,
  openEmailApp,
  type EmailFormAnswers,
  type EmailFormErrors,
} from '@/lib/email-form'

const LABEL_CLASS = 'block mb-[6px] text-[1.125rem] font-[600]'
const FIELD_CLASS =
  'block w-full rounded-md border border-gray-500 bg-white px-[14px] py-[12px] text-[1rem] leading-[150%] scroll-mt-[120px] aria-invalid:border-red-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#2A6682]'
const SMALL_BUTTON_CLASS =
  'rounded-md border border-[#2A6682] bg-white px-[16px] py-[10px] text-[1rem] font-[600] text-[#2A6682] hover:bg-[#2A6682] hover:text-white transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#2A6682]'

interface EmailFormProps {
  /** The charity's own address, shown in the "one step left" panel. */
  address: string
  /** Choices for "Reason for writing". The chosen one is the email's subject. */
  reasons: readonly string[]
}

/**
 * Turns three answers into an email in the visitor's own email app. It sends
 * nothing to a server and stores nothing (see src/lib/email-form.ts).
 *
 * The fields have no `name` attribute on purpose: if the browser submits the
 * form itself, before this script has loaded, no answer ends up in the page's
 * address. Without JavaScript the form is hidden, and the address that
 * ContactForm always shows is the way to write.
 */
export default function EmailForm({ address, reasons }: EmailFormProps) {
  const id = useId()
  const panelRef = useRef<HTMLDivElement>(null)
  const [answers, setAnswers] = useState<EmailFormAnswers>({ name: '', reason: '', message: '' })
  const [errors, setErrors] = useState<EmailFormErrors>({})
  // The email handed to the email app, or null until the button is pressed.
  const [email, setEmail] = useState<ReturnType<typeof emailLink> | null>(null)
  const [copyResult, setCopyResult] = useState('')

  // Focus is what makes a screen reader read the panel, and it is where the
  // visitor finds themselves on coming back from the email app.
  useEffect(() => {
    if (email) panelRef.current?.focus()
  }, [email])

  const change = (field: keyof EmailFormAnswers, value: string) => {
    setAnswers((current) => ({ ...current, [field]: value }))
    setErrors((current) => ({ ...current, [field]: undefined }))
    // The panel is about the email as it was; an edit makes it out of date.
    setEmail(null)
  }

  const handleSubmit = (event: React.SyntheticEvent) => {
    event.preventDefault()
    const found = emailFormErrors(answers)
    setErrors(found)
    const firstWrong = (['name', 'reason', 'message'] as const).find((field) => found[field])
    if (firstWrong) {
      setEmail(null)
      document.getElementById(`${id}-${firstWrong}`)?.focus()
      return
    }
    const link = emailLink(answers)
    setCopyResult('')
    setEmail(link)
    openEmailApp(link.href)
  }

  const copyMessage = async () => {
    try {
      await navigator.clipboard.writeText(emailText(answers))
      setCopyResult('Copied. Now paste it into your email.')
    } catch {
      setCopyResult('Copying did not work. Select your message above and copy it from there.')
    }
  }

  /** Attributes every field shares, tying it to its error when it has one. */
  const fieldProps = (field: keyof EmailFormAnswers, hintId?: string) => ({
    id: `${id}-${field}`,
    required: true,
    value: answers[field],
    // Always set: some screen readers call an empty required field invalid
    // before the visitor has had a chance to fill it in.
    'aria-invalid': Boolean(errors[field]),
    'aria-describedby':
      [hintId, errors[field] && `${id}-${field}-error`].filter(Boolean).join(' ') || undefined,
    onChange: (
      event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
    ) => change(field, event.target.value),
  })

  const errorNote = (field: keyof EmailFormAnswers) =>
    errors[field] && (
      <p id={`${id}-${field}-error`} className="mt-[6px] text-[1rem] text-red-700">
        {errors[field]}
      </p>
    )

  return (
    <form noValidate onSubmit={handleSubmit} className="noscript:hidden">
      <p className="mb-[24px] text-[1.125rem] leading-[150%]">
        The button opens your own email app with your message filled in, and you press send there.
        This website never receives or keeps your message. Please fill in all three fields.
      </p>

      <div className="mb-[20px]">
        <label htmlFor={`${id}-name`} className={LABEL_CLASS}>
          Your name
        </label>
        <input
          {...fieldProps('name')}
          type="text"
          autoComplete="name"
          maxLength={100}
          className={FIELD_CLASS}
        />
        {errorNote('name')}
      </div>

      <div className="mb-[20px]">
        <label htmlFor={`${id}-reason`} className={LABEL_CLASS}>
          Reason for writing
        </label>
        <select {...fieldProps('reason')} className={FIELD_CLASS}>
          <option value="">Choose a reason</option>
          {reasons.map((reason) => (
            <option key={reason} value={reason}>
              {reason}
            </option>
          ))}
        </select>
        {errorNote('reason')}
      </div>

      <div className="mb-[24px]">
        <label htmlFor={`${id}-message`} className={LABEL_CLASS}>
          Your message
        </label>
        <textarea
          {...fieldProps('message', `${id}-message-hint`)}
          rows={6}
          className={FIELD_CLASS}
        />
        <p id={`${id}-message-hint`} className="mt-[6px] text-[1rem] text-gray-700">
          Up to {MESSAGE_LIMIT.toLocaleString('en-US')} characters.
        </p>
        {errorNote('message')}
      </div>

      <button
        type="submit"
        className="mx-auto flex items-center justify-center rounded-[27px] bg-[#2A6682] px-[32px] py-[18px] text-[1.25rem] font-[400] text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#2A6682]"
      >
        Open my email app
      </button>

      {email && (
        <div
          ref={panelRef}
          tabIndex={-1}
          role="group"
          aria-labelledby={`${id}-panel-title`}
          aria-describedby={`${id}-panel-text`}
          className="mt-[24px] border-l-4 border-[#2A6682] bg-gray-100 p-[18px] text-[1rem] leading-[150%] focus:outline-none"
        >
          <p id={`${id}-panel-title`} className="text-[1.125rem] font-[600]">
            One step left
          </p>
          <p id={`${id}-panel-text`} className="mt-[6px] break-words">
            {email.complete
              ? 'Press send in your email app. If nothing opened, copy your message and email it to '
              : 'Your message is too long to fill in for you. Copy it, then paste it into the email to '}
            {address}.
          </p>
          <div className="mt-[14px] flex flex-wrap gap-[10px]">
            <button type="button" onClick={copyMessage} className={SMALL_BUTTON_CLASS}>
              Copy my message
            </button>
            {/* A button, not a mailto: link: analytics tools record the address
                of a clicked link, and this one holds the visitor's message. */}
            <button
              type="button"
              onClick={() => openEmailApp(email.href)}
              className={SMALL_BUTTON_CLASS}
            >
              Open my email app again
            </button>
          </div>
          <p role="status" className="mt-[10px]">
            {copyResult}
          </p>
        </div>
      )}
    </form>
  )
}
