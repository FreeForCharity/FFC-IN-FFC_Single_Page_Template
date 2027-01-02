'use client'

import React from 'react'
import Link from 'next/link'
import { FiMail, FiPhone, FiMapPin, FiArrowRight, FiLink2 } from 'react-icons/fi'
import { FaFacebookF, FaLinkedinIn, FaGithub } from 'react-icons/fa'
import { FaXTwitter } from 'react-icons/fa6'
import type { IconType } from 'react-icons'
import { SaleShareOptOut } from '@/components/sale-share-opt-out'

import { irsStatusHref, isPending, mailtoHref, publishedPhone, siteConfig } from '@/lib/site.config'
import { eventsSectionVisible } from '@/lib/events/visibility'
import {
  faqSectionVisible,
  anyProgramsSectionVisible,
  contactFormSectionVisible,
  teamSectionVisible,
} from '@/lib/section-visibility'
import PendingNote from '@/components/ui/PendingNote'
import { MANAGE_THIS_SITE_TEXT, manageThisSiteHref } from '@/lib/manage-this-site'

// Footer-standard placeholder styling on the black footer background.
const PENDING_NOTE_CLASS = 'text-[0.9375rem] text-gray-300'

// Maps a social link's label (as defined in siteConfig.social) to an icon.
// Unknown labels fall back to a generic link icon (FiLink2) so a charity
// that adds a new social network — Bluesky, Mastodon, YouTube, etc. — gets a
// sensible placeholder instead of a misleading GitHub mark.
const socialIconByLabel: Record<string, IconType> = {
  Facebook: FaFacebookF,
  'X (Twitter)': FaXTwitter,
  Twitter: FaXTwitter,
  X: FaXTwitter,
  LinkedIn: FaLinkedinIn,
  GitHub: FaGithub,
}

const Footer: React.FC = () => {
  const phone = publishedPhone()
  const currentYear = React.useMemo(() => new Date().getFullYear(), [])
  const manageHref = manageThisSiteHref()
  const socialLinks = siteConfig.social.filter((s) => s.href.trim())
  const ein = siteConfig.ein.trim()
  const guidestarProfileUrl = siteConfig.guidestar.profileUrl.trim()
  const guidestarSealUrl = siteConfig.guidestar.sealUrl.trim()
  const guidestarDirectUrl = siteConfig.guidestar.directProfileUrl.trim()
  // Anything shown under "Endorsements": a Candid seal or profile, the labelled
  // slot for a pending profile, or the IRS record. With none of them, the
  // column is about the organization instead of a heading with nothing under it.
  const hasEndorsement = Boolean(
    (guidestarProfileUrl && guidestarSealUrl) ||
    guidestarDirectUrl ||
    isPending('guidestar') ||
    irsStatusHref()
  )
  // Trim so whitespace-only config behaves like empty (link/clause self-hides).
  const taxStatusLabel = siteConfig.taxStatusLabel.trim()
  // Same predicate the Events section uses to self-hide, so the quick-link
  // never points at a missing #events anchor.
  const showEventsLink = eventsSectionVisible()
  return (
    <footer className="bg-black text-white">
      <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 py-12 px-4 md:px-6 lg:px-8">
        {/* Column 1: Endorsements, or the charity's mission until it has one */}
        <div className="space-y-6 px-4 sm:px-0">
          <h2 className="text-[1.75rem] text-white">
            {hasEndorsement ? 'Endorsements' : 'Our Organization'}
          </h2>

          <div className="space-y-4">
            {!hasEndorsement && siteConfig.mission.trim() && (
              <p className="text-[1rem] leading-[150%] lato-font">{siteConfig.mission}</p>
            )}
            {/* The seal and the direct link are transparency claims. The seal
                renders only when both its widget URL and the profile link are
                configured, the direct link only when its own URL is, so a
                charity with no profile shows neither rather than someone else's. */}
            {guidestarProfileUrl && guidestarSealUrl && (
              <a
                href={guidestarProfileUrl}
                aria-label={`View ${siteConfig.name}'s Candid Seal of Transparency profile (opens in a new tab)`}
                target="_blank"
                rel="noopener noreferrer"
              >
                {/* Candid's live seal widget: it shows the level Candid awards
                    today, so the footer never claims a stale or wrong level. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={guidestarSealUrl}
                  alt="Candid Seal of Transparency"
                  width={108}
                  height={108}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                />
              </a>
            )}
            {isPending('guidestar') && (
              <div>
                <p className="font-[500] text-[1.375rem]">GuideStar / Candid Profile</p>
                <PendingNote className={PENDING_NOTE_CLASS} />
              </div>
            )}
            {guidestarDirectUrl && (
              <Link
                href={guidestarDirectUrl}
                className="group relative my-4 flex w-full max-w-[230px] items-center justify-between
                  border-2 border-[#2ea3f2] bg-black px-5 py-2.5 text-[#2ea3f2]
                  transition-all duration-300 hover:border-transparent aria-font"
              >
                <span className="text-[1.0625rem] font-medium leading-tight sm:text-[1.125rem] md:text-[1.25rem] transition-transform duration-300 group-hover:-translate-x-1">
                  Direct GuideStar Profile Link
                </span>

                <FiArrowRight
                  className="h-8 w-8 translate-x-2 opacity-0 text-[#2ea3f2] transition-all duration-300 group-hover:translate-x-0 group-hover:opacity-100"
                  strokeWidth={2}
                />
              </Link>
            )}

            {/* A pending EIN shows the placeholder; an empty, non-pending EIN
                (the charity has none) drops the line rather than print "EIN:". */}
            {(ein || isPending('ein')) && (
              <p>
                <span className="font-[500] text-[1.375rem]">
                  {isPending('ein') ? `${siteConfig.name} EIN:` : `${siteConfig.name} EIN: ${ein}`}
                </span>
                {isPending('ein') && <PendingNote className={PENDING_NOTE_CLASS} />}
              </p>
            )}
            {/* The 501(c)(3) claim's evidence: this EIN's own IRS record on
                ProPublica. Rendered only when the site makes that claim. */}
            {irsStatusHref() && (
              <p>
                <a
                  href={irsStatusHref()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline text-[1.125rem] aria-font"
                >
                  Verify our IRS 501(c)(3) status (ProPublica)
                </a>
              </p>
            )}
          </div>
        </div>

        {/* Column 2: Quick Links */}
        <div className="space-y-6 px-4 sm:px-0">
          <h2 className="text-[1.75rem] text-white">Quick Links</h2>

          <nav aria-label="Quick links">
            <ul className="space-y-2 text-sm lato-font">
              {[
                { name: 'Home', href: '/#hero' },
                { name: 'Mission', href: '/#mission' },
                // Programs / Events / FAQ self-hide (section-visibility.ts /
                // eventsSectionVisible); drop the dead quick-link too.
                ...(anyProgramsSectionVisible() ? [{ name: 'Programs', href: '/#programs' }] : []),
                ...(showEventsLink ? [{ name: 'Events', href: '/#events' }] : []),
                // The sections behind these anchors always render; a pending
                // donation / volunteer URL also shows its placeholder here.
                { name: 'Donate', href: '/#donate', pending: isPending('donationUrl') },
                { name: 'Volunteer', href: '/#volunteer', pending: isPending('volunteerUrl') },
                ...(faqSectionVisible() ? [{ name: 'FAQ', href: '/#faq' }] : []),
                ...(teamSectionVisible() ? [{ name: 'Team', href: '/#team' }] : []),
                ...(contactFormSectionVisible() ? [{ name: 'Contact', href: '/#contact' }] : []),
                // FFC footer standard: every supported charity site links back
                // to the supporting org's hub. Always rendered — keep this
                // entry when customizing a fork.
                { name: 'Supported Charity Login', href: siteConfig.supportedBy.hubUrl },
              ].map((link) => {
                const isExternal = link.href.startsWith('http')
                return (
                  <li key={link.name}>
                    <Link
                      href={link.href}
                      target={isExternal ? '_blank' : undefined}
                      rel={isExternal ? 'noopener noreferrer' : undefined}
                      className="hover:text-[#F58C23] hover:tracking-widest transition-all text-[1rem] font-[500]"
                    >
                      {link.name}
                    </Link>
                    {'pending' in link && link.pending && (
                      <PendingNote className={PENDING_NOTE_CLASS} />
                    )}
                  </li>
                )
              })}
            </ul>
          </nav>

          <div className="space-y-3">
            <h3 className="text-[1.75rem] text-white">{siteConfig.name} Policy</h3>
            <nav aria-label="Policy links">
              <ul className="space-y-1 text-sm lato-font">
                {/* FFC footer standard: six policy pages, every one the site's
                    own organization's. There is ONE donation policy, branded
                    like the rest; the supporting organization's separate
                    donation policy page and link were retired. */}
                {[
                  {
                    name: `${siteConfig.name} Donation Policy`,
                    href: '/donation-policy',
                  },
                  {
                    name: `${siteConfig.name} Privacy Policy`,
                    href: '/privacy-policy',
                  },
                  {
                    name: `${siteConfig.name} Cookie Policy`,
                    href: '/cookie-policy',
                  },
                  {
                    name: `${siteConfig.name} Terms of Service`,
                    href: '/terms-of-service',
                  },
                  {
                    name: `${siteConfig.name} Vulnerability Disclosure Policy`,
                    href: '/vulnerability-disclosure-policy',
                  },
                  {
                    name: `${siteConfig.name} Security Acknowledgement`,
                    href: '/security-acknowledgements',
                  },
                ].map((link) => (
                  <li key={link.name}>
                    <Link
                      href={link.href}
                      className="hover:text-[#F58C23] hover:tracking-widest transition-all text-[1rem] font-[500]"
                    >
                      {link.name}
                    </Link>
                  </li>
                ))}
                <li>
                  {/* Persistent consent re-entry point (withdrawing consent must
                      stay as easy as giving it): reopens the preferences modal
                      the cookie-consent banner registers on window. */}
                  <button
                    type="button"
                    onClick={() => window.openCookiePreferences?.()}
                    className="hover:text-[#F58C23] hover:tracking-widest transition-all text-[1rem] font-[500]"
                  >
                    Cookie Preferences
                  </button>
                </li>
                <li>
                  {/* Statutory opt-out of advertising data sharing (CCPA/CPRA
                      and the Colorado / Connecticut equivalents). Required to
                      be reachable from every page, which is why it lives here
                      rather than only inside the preferences modal. */}
                  <SaleShareOptOut className="hover:text-[#F58C23] hover:tracking-widest transition-all text-[1rem] font-[500] text-left" />
                </li>
              </ul>
            </nav>
          </div>
        </div>

        {/* Column 3: Contact Us */}
        <div className="space-y-6 px-4 sm:px-0">
          <h2 className="text-[1.75rem] text-white">Contact Us</h2>

          <div className="space-y-4 text-sm">
            <div className="flex items-start gap-3">
              <FiMail className="w-10 h-10 text-orange-500 flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-[500] text-[1.375rem]">E-mail</p>
                {isPending('email') ? (
                  <PendingNote className={PENDING_NOTE_CLASS} />
                ) : (
                  <a
                    href={mailtoHref()}
                    className="font-[500] text-[0.9375rem] hover:text-cyan-400 transition-colors break-all aria-font"
                  >
                    {siteConfig.contactEmail}
                  </a>
                )}
              </div>
            </div>

            {/* A charity that publishes no number gets no "Call Us" block, not a
                tel: link that dials nothing. A pending number shows the placeholder,
                with no tel: link. */}
            {isPending('phone') && (
              <div className="flex items-start gap-3">
                <FiPhone className="w-10 h-10 text-orange-500 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="font-[500] text-[1.375rem]">Call Us Today</p>
                  <PendingNote className={PENDING_NOTE_CLASS} />
                </div>
              </div>
            )}
            {phone && (
              <div className="flex items-start gap-3">
                <FiPhone className="w-10 h-10 text-orange-500 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="font-[500] text-[1.375rem]">Call Us Today</p>
                  <a
                    href={`tel:${phone.tel}`}
                    className="font-[500] text-[1rem] hover:text-cyan-400 transition-colors aria-font"
                  >
                    {phone.display}
                  </a>
                </div>
              </div>
            )}

            {/* A pending address shows the placeholder, with no map link. */}
            {isPending('address') && (
              <div className="flex items-start gap-3">
                <FiMapPin className="w-10 h-10 text-orange-500 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="font-[500] text-[1.375rem]">Address</p>
                  <PendingNote className={PENDING_NOTE_CLASS} />
                </div>
              </div>
            )}

            {siteConfig.addresses.map((address) => (
              <a
                key={address.label}
                href={address.mapUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-start gap-3 hover:opacity-80 transition-opacity"
              >
                <FiMapPin className="w-10 h-10 text-orange-500 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="font-[500] text-[1.375rem]">{address.label}</p>
                  <p className="font-[500] text-[1rem] aria-font">
                    {address.lines.map((line, i) => (
                      <React.Fragment key={i}>
                        {i > 0 && <br />}
                        {line}
                      </React.Fragment>
                    ))}
                  </p>
                  {/* The accessible name must contain the visible text
                      (WCAG 2.5.3 label-in-name), so instead of an aria-label
                      that replaces it, append screen-reader-only context. */}
                  <span className="sr-only">(opens in Google Maps)</span>
                </div>
              </a>
            ))}

            {isPending('social') && (
              <div className="pt-4">
                <p className="font-[500] text-[1.375rem]">Social Media</p>
                <PendingNote className={PENDING_NOTE_CLASS} />
              </div>
            )}
            <div className="flex gap-3 pt-4">
              {socialLinks.map(({ href, label }) => {
                const Icon = socialIconByLabel[label] ?? FiLink2
                return (
                  <a
                    key={`${label}-${href}`}
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={label}
                    className="bg-orange-500 p-2 rounded-full hover:bg-orange-600 transition-colors"
                  >
                    <Icon className="w-6 h-6 text-white" />
                  </a>
                )
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Bar */}
      <div className="mt-12 py-6 px-4 border-t border-gray-800 text-center text-[1.125rem] font-[500] w-full aria-font">
        <p>
          © {currentYear} All Rights Are Reserved by {siteConfig.name}
          {taxStatusLabel ? ` ${taxStatusLabel}` : ''}
          {/* FFC footer standard: the permanent "Supported by" attribution.
              Always rendered — do NOT remove or hide it when customizing. */}
          {' | Supported by '}
          <Link
            href={siteConfig.supportedBy.url}
            className="underline text-[#2EA3F2] hover:text-[#2EA3F2] transition-colors"
          >
            {siteConfig.supportedBy.name}
          </Link>
          {manageHref && (
            <>
              {' | '}
              {/* FFC footer standard: "Manage this site" goes to this site's own
                  repository README, which explains how the charity's team edits
                  the site. Keep it when customizing. */}
              <a
                href={manageHref}
                rel="noopener"
                className="underline text-[#2EA3F2] hover:text-[#2EA3F2] transition-colors"
              >
                {MANAGE_THIS_SITE_TEXT}
              </a>
            </>
          )}
          {siteConfig.parentOrg && (
            <>
              {' | A project of '}
              <Link
                href={siteConfig.parentOrg.url}
                className="underline text-[#2EA3F2] hover:text-[#2EA3F2] transition-colors"
              >
                {siteConfig.parentOrg.name}
              </Link>
            </>
          )}
        </p>
      </div>
    </footer>
  )
}

export default Footer
