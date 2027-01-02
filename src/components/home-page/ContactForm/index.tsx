import React from 'react'
import ContactEmail from '@/components/ui/ContactEmail'
import PendingNote from '@/components/ui/PendingNote'
import { contactFormReasons, siteConfig } from '@/lib/site.config'
import { contactFormSectionVisible } from '@/lib/section-visibility'
import EmailForm from './EmailForm'

/**
 * The contact form: a title, a list of reasons to write and the address, all
 * from src/lib/site.config.ts (`contactForm` and `contactEmail`). It opens the
 * visitor's own email app; there is no server behind it.
 *
 * The address is always shown as text too, for visitors with no email app and
 * for when JavaScript is off. While it is still awaiting the charity
 * (`pending` lists 'email') the placeholder stands in for the form, and with
 * no address at all the section hides: see contactFormSectionVisible().
 */
const ContactForm = () => {
  if (!contactFormSectionVisible()) return null
  const address = siteConfig.contactEmail.trim()
  return (
    <section id="contact" aria-labelledby="contact-heading" className="py-[50px]">
      <div className="w-[90%] max-w-[640px] mx-auto lato-font">
        <h2
          id="contact-heading"
          className="mb-[30px] font-[400] text-[2.5rem] lg:text-[3rem] leading-[120%] tracking-[0] text-center faustina-font"
        >
          {siteConfig.contactForm?.title}
        </h2>
        {address ? (
          <>
            <p className="mb-[24px] text-[1.125rem] leading-[150%] break-words">
              Our email address is{' '}
              <ContactEmail email={address} className="text-[#2A6682] underline" />.
            </p>
            <EmailForm address={address} reasons={contactFormReasons()} />
          </>
        ) : (
          <PendingNote className="text-center text-[1.25rem] text-gray-700" />
        )}
      </div>
    </section>
  )
}

export default ContactForm
