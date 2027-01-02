import React from 'react'
import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { axe, toHaveNoViolations } from 'jest-axe'
import ContactForm from '@/components/home-page/ContactForm'
import { MESSAGE_LIMIT, openEmailApp } from '@/lib/email-form'
import { PENDING_TEXT, type SiteConfig } from '@/lib/site.config'
import { asCharitySite, restoreSiteConfig } from '../../helpers/site-identity'

// jsdom cannot open an email app, so the one call that does is replaced.
jest.mock('@/lib/email-form', () => ({
  ...jest.requireActual('@/lib/email-form'),
  openEmailApp: jest.fn(),
}))

expect.extend(toHaveNoViolations)

const ADDRESS = 'hello@riverbend-pantry.example'
const contactForm = {
  show: true,
  title: 'Write to the pantry',
  reasons: ['Ask about our programs', 'Offer to help'],
}

const setCharity = (overrides: Partial<SiteConfig> = {}) =>
  asCharitySite({ contactEmail: ADDRESS, contactForm, ...overrides })

const field = (name: RegExp) => screen.getByLabelText(name)
const submit = () => fireEvent.click(screen.getByRole('button', { name: 'Open my email app' }))

function fillIn(message = 'Hello & welcome\nSecond line') {
  fireEvent.change(field(/your name/i), { target: { value: 'Ana Test' } })
  fireEvent.change(field(/reason for writing/i), { target: { value: 'Offer to help' } })
  fireEvent.change(field(/your message/i), { target: { value: message } })
}

describe('ContactForm', () => {
  const clipboard = Object.getOwnPropertyDescriptor(navigator, 'clipboard')
  const setClipboard = (value: unknown) =>
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value })

  beforeEach(() => {
    jest.mocked(openEmailApp).mockClear()
    setCharity()
  })
  afterEach(() => {
    restoreSiteConfig()
    if (clipboard) Object.defineProperty(navigator, 'clipboard', clipboard)
    else Reflect.deleteProperty(navigator, 'clipboard')
  })

  it('takes its title, reasons and address from the site config', () => {
    const { container } = render(<ContactForm />)
    expect(screen.getByRole('heading', { level: 2, name: contactForm.title })).toBeInTheDocument()
    expect(
      within(field(/reason for writing/i))
        .getAllByRole('option')
        .map((option) => option.textContent)
    ).toEqual(['Choose a reason', ...contactForm.reasons])
    // The address stands beside the form, so it is there without JavaScript.
    const link = screen.getByRole('link', { name: ADDRESS })
    expect(link).toHaveAttribute('href', `mailto:${ADDRESS}`)
    expect(container.querySelector('form')).not.toContainElement(link)
  })

  it('asks for a name, a reason and a message only, each required', () => {
    const { container } = render(<ContactForm />)
    const fields = [...container.querySelectorAll('input, select, textarea')]
    expect(fields).toEqual([
      field(/your name/i),
      field(/reason for writing/i),
      field(/your message/i),
    ])
    for (const element of fields) {
      expect(element).toBeRequired()
      // No `name`: a submit before the script loads puts no answer in the URL.
      expect(element).not.toHaveAttribute('name')
    }
  })

  it('says what the button does and how long a message may be', () => {
    render(<ContactForm />)
    expect(screen.getByText(/opens your own email app.*you press send there/i)).toBeInTheDocument()
    expect(
      screen.getByText(/this website never receives or keeps your message/i)
    ).toBeInTheDocument()
    expect(field(/your message/i)).toHaveAccessibleDescription('Up to 1,500 characters.')
  })

  it('points out each missing answer, moves to the first and opens nothing', () => {
    render(<ContactForm />)
    submit()
    expect(field(/your name/i)).toHaveFocus()
    expect(field(/your name/i)).toHaveAccessibleDescription('Please enter your name.')
    expect(field(/reason for writing/i)).toHaveAccessibleDescription('Please choose a reason.')
    expect(field(/your message/i)).toHaveAccessibleDescription(
      'Up to 1,500 characters. Please write a message.'
    )
    for (const name of [/your name/i, /reason for writing/i, /your message/i]) {
      expect(field(name)).toBeInvalid()
    }
    expect(openEmailApp).not.toHaveBeenCalled()
  })

  it('clears an error once that field is answered', () => {
    render(<ContactForm />)
    submit()
    fireEvent.change(field(/your name/i), { target: { value: 'Ana' } })
    expect(screen.queryByText('Please enter your name.')).toBeNull()
    expect(field(/your name/i)).toHaveAttribute('aria-invalid', 'false')
    expect(screen.getByText('Please choose a reason.')).toBeInTheDocument()
  })

  it('opens nothing for a message over the limit, and keeps what was typed', () => {
    render(<ContactForm />)
    const long = 'x'.repeat(MESSAGE_LIMIT + 1)
    fillIn(long)
    submit()
    expect(field(/your message/i)).toHaveFocus()
    expect(field(/your message/i)).toHaveValue(long)
    expect(openEmailApp).not.toHaveBeenCalled()
  })

  it('opens the email app with the answers, then says what to do if nothing opened', () => {
    render(<ContactForm />)
    fillIn()
    submit()
    const href = `mailto:${ADDRESS}?subject=Offer%20to%20help&body=Hello%20%26%20welcome%0D%0ASecond%20line%0D%0A%0D%0AAna%20Test`
    expect(openEmailApp).toHaveBeenCalledTimes(1)
    expect(openEmailApp).toHaveBeenCalledWith(href)

    const panel = screen.getByRole('group', { name: 'One step left' })
    expect(panel).toHaveFocus()
    expect(panel).toHaveTextContent(`copy your message and email it to ${ADDRESS}.`)
    fireEvent.click(within(panel).getByRole('button', { name: 'Open my email app again' }))
    expect(openEmailApp).toHaveBeenLastCalledWith(href)
  })

  it('asks the visitor to paste a message too long for the link', () => {
    render(<ContactForm />)
    fillIn('日'.repeat(MESSAGE_LIMIT))
    submit()
    expect(openEmailApp).toHaveBeenCalledWith(`mailto:${ADDRESS}?subject=Offer%20to%20help`)
    expect(screen.getByRole('group', { name: 'One step left' })).toHaveTextContent(
      `paste it into the email to ${ADDRESS}.`
    )
  })

  it('takes the panel away when an answer changes', () => {
    render(<ContactForm />)
    fillIn()
    submit()
    fireEvent.change(field(/your message/i), { target: { value: 'Something new' } })
    expect(screen.queryByRole('group', { name: 'One step left' })).toBeNull()
  })

  it('copies the whole message and says so', async () => {
    const writeText = jest.fn().mockResolvedValue(undefined)
    setClipboard({ writeText })
    render(<ContactForm />)
    fillIn()
    submit()
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Copy my message' }))
    })
    expect(writeText).toHaveBeenCalledWith(
      'Subject: Offer to help\n\nHello & welcome\nSecond line\n\nAna Test'
    )
    expect(screen.getByRole('status')).toHaveTextContent('Copied.')
  })

  it.each([
    ['refuses', { writeText: () => Promise.reject(new Error('denied')) }],
    ['has no clipboard', undefined],
  ])('says so when the browser %s', async (_case, value) => {
    setClipboard(value)
    render(<ContactForm />)
    fillIn()
    submit()
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Copy my message' }))
    })
    expect(screen.getByRole('status')).toHaveTextContent('Copying did not work.')
  })

  it('shows the placeholder, no form and no link while the email is pending', () => {
    setCharity({ contactEmail: '', pending: ['email'] })
    const { container } = render(<ContactForm />)
    expect(screen.getByText(PENDING_TEXT)).toBeInTheDocument()
    expect(container.querySelector('form, a')).toBeNull()
  })

  it.each([
    ['there is no email address', { contactEmail: ' ' }],
    ['it is switched off', { contactForm: { ...contactForm, show: false } }],
    ['it has no title', { contactForm: { ...contactForm, title: ' ' } }],
    ['it has no reasons', { contactForm: { ...contactForm, reasons: [' '] } }],
    ['the config has no form', { contactForm: undefined }],
  ])('renders nothing when %s', (_case, overrides) => {
    setCharity(overrides)
    const { container } = render(<ContactForm />)
    expect(container).toBeEmptyDOMElement()
  })

  it('has no accessibility violations, empty, with errors or with the panel open', async () => {
    const { container } = render(<ContactForm />)
    expect(await axe(container)).toHaveNoViolations()
    submit()
    expect(await axe(container)).toHaveNoViolations()
    fillIn()
    submit()
    expect(await axe(container)).toHaveNoViolations()
  })
})
