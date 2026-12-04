import type { Metadata } from 'next'
import Link from 'next/link'
import BreadcrumbSchema from '@/components/seo/BreadcrumbSchema'
import { pageMetadata } from '@/lib/page-metadata'
import { legalContact, publishedPhone, siteConfig, siteUrl } from '@/lib/site.config'
import ContactEmail from '@/components/ui/ContactEmail'
import ContactLocation, { hasContactLocation } from '@/components/ui/ContactLocation'

const PAGE_NAME = 'Privacy Policy'
const CANONICAL_PATH = '/privacy-policy'

// Bare page name as title (the root layout template appends the brand);
// per-page OG/Twitter handling is documented in src/lib/page-metadata.ts.
export const metadata: Metadata = pageMetadata({
  title: PAGE_NAME,
  description: `Privacy Policy for the ${siteConfig.name} website`,
  canonical: CANONICAL_PATH,
})

export default function PrivacyPolicy() {
  const legal = legalContact()
  // Every way this policy tells a data subject to reach us comes from
  // siteConfig, so a rebranded site routes privacy requests to its own
  // organization. The phone follows the footer's rule: shown only when both
  // halves are configured.
  const phone = publishedPhone()
  const link = 'text-[#0062CC] underline'
  const contact = (
    <>
      <ContactEmail email={legal.email} className={link} />
      {phone && (
        <>
          {' '}
          or{' '}
          <a href={`tel:${phone.tel}`} className={link}>
            {phone.display}
          </a>
        </>
      )}
    </>
  )
  return (
    <div className="pt-[140px] pb-[54px]">
      <BreadcrumbSchema name={PAGE_NAME} path={CANONICAL_PATH} />
      <div className="py-[27px] w-[90%] md:w-[80%] mx-auto">
        <div className="aria-font">
          <p className="text-[0.875rem] text-[#666] pb-[10px] leading-[1.5rem] font-[500]"></p>
          <h1 className="text-[1.875rem] text-[#333] pb-[10px] leading-[1em] font-[500]">
            <strong>Privacy Policy</strong>
          </h1>
          <p className="text-[0.875rem] text-[#666] pb-[10px] leading-[1.5rem] font-[500]">
            <em>Effective Date: 08-30-2026</em>
          </p>

          {/* Section 1 */}
          <h2 className="text-[1.625rem] leading-[1.625rem] font-[700] text-[#333] mb-[10px]">
            <strong>1. Introduction</strong>
          </h2>
          <p className="text-[0.875rem] text-[#666] pb-[10px] leading-[1.5rem] font-[500]">
            At {siteConfig.name}, accessible from {siteUrl('/')}, your privacy is one of our primary
            concerns. This Privacy Policy document contains types of information we collect and
            record, and how we use it. By using our website, you hereby consent to our Privacy
            Policy and agree to its terms.
          </p>

          {/* Section 2 */}
          <h2 className="text-[1.625rem] leading-[1.625rem] font-[700] text-[#333] mb-[10px]">
            <strong>2. Who We Are</strong>
          </h2>
          <p className="text-[0.875rem] text-[#666] pb-[10px] leading-[1.5rem] font-[500]">
            Our website address is: {siteUrl('/')}
          </p>

          {/* Section 3 */}
          <h2 className="text-[1.625rem] leading-[1.625rem] font-[700] text-[#333] mb-[10px]">
            <strong>3. Information We Collect</strong>
          </h2>

          <p className="text-[0.875rem] text-[#666] pb-[10px] leading-[1.5rem] font-[500]">
            <strong>3.1. Comments</strong>
          </p>
          <p className="text-[0.875rem] text-[#666] pb-[10px] leading-[1.5rem] font-[500]">
            When visitors leave comments on the site, we collect:
          </p>
          <ul className="list-disc list-inside space-y-[4px] pb-[1em]">
            <li className="text-[0.875rem] text-[#666] leading-[1.5rem] font-[500]">
              <strong>Data from the comments form:</strong> This includes your name, email address,
              website, and the comment itself.
            </li>
            <li className="text-[0.875rem] text-[#666] leading-[1.5rem] font-[500]">
              <strong>IP Address and Browser User Agent String:</strong> To assist with spam
              detection and enhance security.
            </li>
            <li className="text-[0.875rem] text-[#666] leading-[1.5rem] font-[500]">
              <strong>Gravatar Service:</strong> An anonymized string created from your email
              address (also called a hash) may be provided to the Gravatar service to see if you are
              using it. After approval of your comment, your profile picture (if available) is
              visible to the public in the context of your comment. The Gravatar service privacy
              policy is available here: Gravatar Privacy Policy
            </li>
          </ul>

          <p className="text-[0.875rem] text-[#666] pb-[10px] leading-[1.5rem] font-[500] mt-[1em]">
            <strong>3.2. Media</strong>
          </p>
          <p className="text-[0.875rem] text-[#666] pb-[10px] leading-[1.5rem] font-[500]">
            If you upload images to the website:
          </p>
          <ul className="list-inside list-disc space-y-[4px] pb-[1em]">
            <li className="text-[0.875rem] text-[#666] leading-[1.5rem] font-[500]">
              <strong>Embedded Location Data:</strong> Please avoid uploading images with embedded
              location data (EXIF GPS) included. Visitors can download and extract any location data
              from images on the website.
            </li>
          </ul>

          <p className="text-[0.875rem] text-[#666] pb-[10px] leading-[1.5rem] font-[500] mt-[1em]">
            <strong>3.3. Cookies</strong>
          </p>
          <p className="text-[0.875rem] text-[#666] pb-[10px] leading-[1.5rem] font-[500]">
            Our website uses cookies to enhance your browsing experience:
          </p>
          <ul className="list-inside list-disc space-y-[4px] pb-[1em]">
            <li className="text-[0.875rem] text-[#666] leading-[1.5rem] font-[500]">
              <strong>Comments Cookies:</strong> When you leave a comment, you may opt-in to saving
              your name, email address, and website in cookies. These are for your convenience for
              future comments and last for one year.
            </li>
            <li className="text-[0.875rem] text-[#666] leading-[1.5rem] font-[500]">
              <strong>Login Cookies:</strong> When you log in, we set up cookies to save your login
              information and screen display choices.
              <ul className="list-disc list-inside ml-[1rem] mt-[4px] pb-[1em] space-y-[2px]">
                <li className="text-[0.875rem] text-[#666] leading-[1.5rem] font-[500]">
                  Login cookies last for two days.
                </li>
                <li className="text-[0.875rem] text-[#666] leading-[1.5rem] font-[500]">
                  Screen options cookies last for one year.
                </li>
                <li className="text-[0.875rem] text-[#666] leading-[1.5rem] font-[500]">
                  Selecting “Remember Me” extends login retention to two weeks.
                </li>
                <li className="text-[0.875rem] text-[#666] leading-[1.5rem] font-[500]">
                  Logging out removes login cookies.
                </li>
              </ul>
            </li>
            <li className="text-[0.875rem] text-[#666] leading-[1.5rem] font-[500]">
              <strong>Temporary Cookies:</strong> Visiting our login page sets a temporary cookie to
              determine if your browser accepts cookies. It contains no personal data and is
              discarded when you close your browser.
            </li>
            <li className="text-[0.875rem] text-[#666] leading-[1.5rem] font-[500]">
              <strong>Editing or Publishing Articles:</strong> This sets an additional cookie in
              your browser, indicating the post ID of the article you just edited. It expires after
              one day.
            </li>
          </ul>

          <p className="text-[0.875rem] text-[#666] pb-[10px] leading-[1.5rem] font-[500] mt-[1em]">
            <strong>3.4. Microsoft Forms - Application Forms</strong>
          </p>
          <p className="text-[0.875rem] text-[#666] pb-[10px] leading-[1.5rem] font-[500]">
            We use Microsoft Forms (forms.office.com) for our charity application process. When you
            submit an application through our website:
          </p>
          <ul className="list-inside list-disc space-y-[4px] pb-[1em]">
            <li className="text-[0.875rem] text-[#666] leading-[1.5rem] font-[500]">
              <strong>Data Collected:</strong> Information you provide in the application form
              (name, email, organization details, etc.)
            </li>
            <li className="text-[0.875rem] text-[#666] leading-[1.5rem] font-[500]">
              <strong>Third-Party Processing:</strong> Microsoft Forms is a service provided by
              Microsoft Corporation. Your form submissions are processed according to
              Microsoft&apos;s privacy policies.
            </li>
            <li className="text-[0.875rem] text-[#666] leading-[1.5rem] font-[500]">
              <strong>Additional Third-Party Services:</strong> Microsoft Forms may use additional
              services (including HubSpot) for form analytics and feedback collection. These are
              controlled by Microsoft, not {siteConfig.name}.
            </li>
            <li className="text-[0.875rem] text-[#666] leading-[1.5rem] font-[500]">
              <strong>Privacy Policy:</strong> Review Microsoft&apos;s privacy practices at{' '}
              <a
                href="https://privacy.microsoft.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#0062CC] underline"
              >
                https://privacy.microsoft.com/
              </a>
            </li>
          </ul>

          <p className="text-[0.875rem] text-[#666] pb-[10px] leading-[1.5rem] font-[500] mt-[1em]">
            <strong>3.5. Embedded Content from Other Websites</strong>
          </p>
          <p className="text-[0.875rem] text-[#666] pb-[10px] leading-[1.5rem] font-[500]">
            Articles on this site may include embedded content (e.g., videos, images, articles).
            Embedded content from other websites behaves as if you have visited the other website
            directly. These websites may:
          </p>
          <ul className="list-inside list-disc space-y-[4px] pb-[1em]">
            <li className="text-[0.875rem] text-[#666] leading-[1.5rem] font-[500]">
              Collect data about you.
            </li>
            <li className="text-[0.875rem] text-[#666] leading-[1.5rem] font-[500]">
              Use cookies.
            </li>
            <li className="text-[0.875rem] text-[#666] leading-[1.5rem] font-[500]">
              Embed additional third-party tracking.
            </li>
            <li className="text-[0.875rem] text-[#666] leading-[1.5rem] font-[500]">
              Monitor your interaction with the embedded content, including tracking your
              interaction if you have an account and are logged in to that website.
            </li>
          </ul>

          <h3 className="text-[1.125rem] leading-[1.625rem] font-[700] text-[#333] mt-[20px] mb-[10px]">
            Events Aggregation
          </h3>
          <p className="text-[0.875rem] text-[#666] pb-[10px] leading-[1.5rem] font-[500]">
            The &quot;Upcoming Events&quot; section aggregates events from our Google Calendar,
            Microsoft 365 calendar, and Facebook page. These sources are fetched server-side at
            build time (every six hours via an automated workflow) and stored as a static JSON
            snapshot in our public source repository. As a result:
          </p>
          <ul className="list-inside list-disc space-y-[4px] pb-[1em]">
            <li className="text-[0.875rem] text-[#666] leading-[1.5rem] font-[500]">
              No third-party cookies, scripts, or tracking pixels are loaded by the events section
              when you view our site.
            </li>
            <li className="text-[0.875rem] text-[#666] leading-[1.5rem] font-[500]">
              We never send your IP address, browser fingerprint, or any other identifier to Google,
              Microsoft, or Meta as part of displaying events.
            </li>
            <li className="text-[0.875rem] text-[#666] leading-[1.5rem] font-[500]">
              When you click &quot;View on Facebook/Google/Microsoft&quot; or &quot;Add to
              calendar&quot;, you leave our site and the destination&apos;s own privacy policy
              applies.
            </li>
            <li className="text-[0.875rem] text-[#666] leading-[1.5rem] font-[500]">
              If an event is deleted at the source, it is removed from our snapshot at the next
              scheduled refresh (up to six hours). For immediate deletion of personal data shown on
              an event, contact us at the address below.
            </li>
          </ul>

          {/* Section 4 */}
          <h2 className="text-[1.625rem] leading-[1.625rem] font-[700] text-[#333] mb-[10px]">
            <strong>4. How We Use Your Information</strong>
          </h2>
          <p className="text-[0.875rem] text-[#666] pb-[10px] leading-[1.5rem] font-[500]">
            We use the collected information for various purposes:
          </p>
          <ul className="list-inside list-disc space-y-[4px] pb-[1em]">
            <li className="text-[0.875rem] text-[#666] leading-[1.5rem] font-[500]">
              <strong>To Operate and Maintain Our Website:</strong> Ensuring smooth functionality
              and user experience.
            </li>
            <li className="text-[0.875rem] text-[#666] leading-[1.5rem] font-[500]">
              <strong>To Improve Customer Service:</strong> Your information helps us respond to
              your requests and support needs more efficiently.
            </li>
            <li className="text-[0.875rem] text-[#666] leading-[1.5rem] font-[500]">
              <strong>To Personalize User Experience:</strong> Understanding how our users utilize
              the services and resources provided.
            </li>
            <li className="text-[0.875rem] text-[#666] leading-[1.5rem] font-[500]">
              <strong>To Process Transactions:</strong> Information provided during transactions is
              used strictly for order processing.
            </li>
            <li className="text-[0.875rem] text-[#666] leading-[1.5rem] font-[500]">
              <strong>To Send Periodic Emails:</strong> Using the email address to send information
              and updates pertaining to your interests.
            </li>
          </ul>

          {/* Section 5 */}
          <h2 className="text-[1.625rem] leading-[1.625rem] font-[700] text-[#333] mb-[10px]">
            <strong>5. Who We Share Your Data With</strong>
          </h2>
          <p className="text-[0.875rem] text-[#666] pb-[10px] leading-[1.5rem] font-[500]">
            We respect your privacy and do not sell, trade, or rent your personal identification
            information to others. However:
          </p>
          <ul className="list-inside list-disc space-y-[4px] pb-[1em]">
            <li className="text-[0.875rem] text-[#666] leading-[1.5rem] font-[500]">
              <strong>Service Providers:</strong> We may share your information with third-party
              service providers to help us operate our website or administer activities on our
              behalf, such as sending out newsletters or surveys.
            </li>
            <li className="text-[0.875rem] text-[#666] leading-[1.5rem] font-[500]">
              <strong>Spam Detection Services:</strong> Visitor comments may be checked through
              automated spam detection services.
            </li>
            <li className="text-[0.875rem] text-[#666] leading-[1.5rem] font-[500]">
              <strong>Legal Obligations:</strong> We may disclose your information if required to do
              so by law or in response to valid requests by public authorities.
            </li>
          </ul>

          {/* Section 6 */}
          <h2 className="text-[1.625rem] leading-[1.625rem] font-[700] text-[#333] mb-[10px]">
            <strong>6. Data Retention</strong>
          </h2>

          <p className="text-[0.875rem] text-[#666] pb-[10px] leading-[1.5rem] font-[500]">
            <strong>6.1. Comments</strong>
          </p>
          <ul className="list-inside list-disc space-y-[4px] pb-[1em]">
            <li className="text-[0.875rem] text-[#666] leading-[1.5rem] font-[500]">
              <strong>Retention Period:</strong> Comments and their metadata are retained
              indefinitely. This allows us to recognize and approve any follow-up comments
              automatically.
            </li>
          </ul>

          <p className="text-[0.875rem] text-[#666] pb-[10px] leading-[1.5rem] font-[500] mt-[1em]">
            <strong>6.2. Registered Users</strong>
          </p>
          <ul className="list-inside list-disc space-y-[4px] pb-[1em]">
            <li className="text-[0.875rem] text-[#666] leading-[1.5rem] font-[500]">
              <strong>User Profiles:</strong> For users that register on our website, we store the
              personal information provided in their user profile.
            </li>
            <li className="text-[0.875rem] text-[#666] leading-[1.5rem] font-[500]">
              <strong>User Rights:</strong> All users can see, edit, or delete their personal
              information at any time (except for changing their username). Website administrators
              can also view and edit this information.
            </li>
          </ul>

          {/* Section 7 */}
          <h2 className="text-[1.625rem] leading-[1.625rem] font-[700] text-[#333] mb-[10px]">
            <strong>7. Your Rights Over Your Data</strong>
          </h2>
          <p className="text-[0.875rem] text-[#666] pb-[10px] leading-[1.5rem] font-[500]">
            You have the following data protection rights:
          </p>
          <ul className="list-inside list-disc space-y-[4px] pb-[1em]">
            <li className="text-[0.875rem] text-[#666] leading-[1.5rem] font-[500]">
              <strong>Access and Portability:</strong> Request a copy of the personal data we hold
              about you.
            </li>
            <li className="text-[0.875rem] text-[#666] leading-[1.5rem] font-[500]">
              <strong>Correction:</strong> Request that we correct any personal information if it is
              inaccurate or incomplete.
            </li>
            <li className="text-[0.875rem] text-[#666] leading-[1.5rem] font-[500]">
              <strong>Erasure:</strong> Request that we erase your personal data, under certain
              conditions.
            </li>
            <li className="text-[0.875rem] text-[#666] leading-[1.5rem] font-[500]">
              <strong>Restrict Processing:</strong> Object to our processing of your personal data,
              under certain conditions.
            </li>
            <li className="text-[0.875rem] text-[#666] leading-[1.5rem] font-[500]">
              <strong>Withdraw Consent:</strong> Withdraw your consent at any time where we relied
              on your consent to process your personal information.
            </li>
          </ul>
          <p className="text-[0.875rem] text-[#666] pb-[10px] leading-[1.5rem] font-[500]">
            To exercise these rights, please contact us at {contact}.
          </p>

          {/* Section 8 */}
          <h2 className="text-[1.625rem] leading-[1.625rem] font-[700] text-[#333] mb-[10px]">
            <strong>8. Your Rights in the European Union, United Kingdom, and EEA (GDPR)</strong>
          </h2>
          <p className="text-[0.875rem] text-[#666] pb-[10px] leading-[1.5rem] font-[500]">
            If you visit from the European Union, the United Kingdom, or the wider European Economic
            Area, the EU General Data Protection Regulation (GDPR) or the UK GDPR applies to our
            handling of your personal data, and this section supplements the rest of this policy.
          </p>
          <p className="text-[0.875rem] text-[#666] pb-[10px] leading-[1.5rem] font-[500]">
            <strong>Legal bases.</strong> We process personal data only on these bases:
          </p>
          <ul className="list-inside list-disc space-y-[4px] pb-[1em]">
            <li className="text-[0.875rem] text-[#666] leading-[1.5rem] font-[500]">
              <strong>Consent:</strong> In the European Economic Area, the United Kingdom and
              Switzerland, Google&apos;s tags set no analytics or advertising cookies and read no
              identifiers from your device until you accept through the cookie consent banner —
              until then they only count visits in an aggregate, cookie-free way. Elsewhere,
              including the United States, analytics cookies are set from your first visit and our
              basis is legitimate interests rather than consent; you can still switch them off at
              any time. Session recording (Microsoft Clarity) and marketing (Meta Pixel) scripts
              load only if you explicitly opt in, everywhere in the world. You can withdraw consent
              at any time via the Cookie Preferences link in the footer; this site then deletes the
              tracking cookies it set, Google&apos;s tags return to that cookie-free state, and the
              opt-in scripts stop loading from your next page view.
            </li>
            <li className="text-[0.875rem] text-[#666] leading-[1.5rem] font-[500]">
              <strong>Legitimate interests:</strong> Operating, securing, and improving this website
              (for example, essential cookies and server logs), balanced against your rights.
            </li>
            <li className="text-[0.875rem] text-[#666] leading-[1.5rem] font-[500]">
              <strong>Legal obligation:</strong> Where processing is required to comply with
              applicable law.
            </li>
          </ul>
          <p className="text-[0.875rem] text-[#666] pb-[10px] leading-[1.5rem] font-[500]">
            <strong>How consent works, in plain language.</strong> We use Google Consent Mode, and
            what it does depends on where you are. If you are in the European Economic Area, the
            United Kingdom or Switzerland, nothing is stored until you accept: Google&apos;s tags
            set no analytics or advertising cookies and read no identifiers from your device, and
            analytics counts your visit only in an aggregate, cookie-free way. Everywhere else —
            including the United States, where this charity operates — analytics cookies are set
            from your first page view without requiring your prior opt-in — the banner is still
            shown, so you can decline — because no law there requires us to ask first and the
            measurement is what tells us whether the site is working. Advertising data is shared
            with Google in those regions too, for the Ad Grants search ads described in the
            California section below, and you can stop that at any time with the{' '}
            <em>Do Not Sell or Share My Personal Information</em> link in the footer or by sending a
            Global Privacy Control signal. To be precise about what happens before an EEA/UK/Swiss
            visitor decides: the tags still load and send a cookie-free signal to Google, which is
            what lets us count visits without identifying anyone; nothing is stored on your device
            and nothing follows you to your next visit. One thing does travel: if you arrived from
            an ad, the click identifier already in your link is carried between pages of this site
            so the ad can still be credited if you accept — until you do, it is stripped from what
            the tags send. You can change your mind at any time via the Cookie Preferences link in
            the footer. See our{' '}
            <Link href="/cookie-policy" className="text-[#0062CC] underline">
              Cookie Policy
            </Link>{' '}
            for details.
          </p>
          <p className="text-[0.875rem] text-[#666] pb-[10px] leading-[1.5rem] font-[500]">
            <strong>Your rights.</strong> You have the right to: access the personal data we hold
            about you; have inaccurate data rectified; have your data erased; restrict or object to
            processing; receive your data in a portable format; and withdraw any consent you have
            given, at any time, without affecting the lawfulness of processing before withdrawal.
          </p>
          <p className="text-[0.875rem] text-[#666] pb-[10px] leading-[1.5rem] font-[500]">
            <strong>Exercising your rights and complaints.</strong> Contact us at {contact} to
            exercise any of these rights; we will respond within the time limits the GDPR sets. You
            also have the right to lodge a complaint with your national data protection supervisory
            authority (in the UK, the Information Commissioner&apos;s Office).
          </p>

          {/* Section 9 */}
          <h2 className="text-[1.625rem] leading-[1.625rem] font-[700] text-[#333] mb-[10px]">
            <strong>9. Your California Privacy Rights (CCPA/CPRA)</strong>
          </h2>
          <p className="text-[0.875rem] text-[#666] pb-[10px] leading-[1.5rem] font-[500]">
            If you are a California resident, the California Consumer Privacy Act, as amended by the
            California Privacy Rights Act (CCPA/CPRA), gives you specific rights, and this section
            supplements the rest of this policy.
          </p>
          <p className="text-[0.875rem] text-[#666] pb-[10px] leading-[1.5rem] font-[500]">
            <strong>We do not sell your personal information for money.</strong> {siteConfig.name}{' '}
            has never received, and does not receive, payment for your personal information.
            California law defines &ldquo;sharing&rdquo; broadly enough to cover what we describe
            next, so we tell you plainly rather than rely on that distinction.
          </p>
          <p className="text-[0.875rem] text-[#666] pb-[10px] leading-[1.5rem] font-[500]">
            <strong>We do share advertising data with Google.</strong> This site advertises through
            Google Ad Grants, the programme that gives nonprofits free search advertising to reach
            people looking to donate or volunteer. Keeping that grant requires us to measure which
            ads lead to those actions, so where advertising storage is permitted we allow Google to
            set advertising cookies and to receive conversion data. Under the CCPA/CPRA this may
            constitute &ldquo;sharing&rdquo; for cross-context behavioral advertising, and you have
            the right to opt out. We do not enable personalized or remarketing advertising — Ad
            Grants accounts cannot use it, and we leave that signal switched off.
          </p>
          <p className="text-[0.875rem] text-[#666] pb-[10px] leading-[1.5rem] font-[500]">
            <strong>How to opt out.</strong> Use the{' '}
            <em>Do Not Sell or Share My Personal Information</em> link in the site footer. We also
            honor the Global Privacy Control (GPC): if your browser or an extension sends that
            signal we treat it as an opt-out automatically, and you need do nothing else. Opting out
            stops advertising data sharing; it does not switch off the basic analytics we use to see
            how the site performs, which you control separately through Cookie Preferences. Visitors
            in the EEA, the UK and Switzerland are never opted in to begin with — nothing is shared
            there until you accept.
          </p>
          <p className="text-[0.875rem] text-[#666] pb-[10px] leading-[1.5rem] font-[500]">
            <strong>When the opt-out takes effect.</strong> For Google&apos;s tags it is immediate:
            the signal is read before any of them load, so a browser sending Global Privacy Control
            never has advertising cookies set at all. The Meta Pixel does not understand that
            signal, so we stop it by hand — opting out deletes the cookies it has already set and
            prevents it loading on any later page. We are being precise rather than reassuring here:
            a Pixel that is already running in the page you are on cannot be unloaded until you
            navigate, and we would rather say so than imply otherwise.
          </p>
          <p className="text-[0.875rem] text-[#666] pb-[10px] leading-[1.5rem] font-[500]">
            One more limit, for the same reason. We record your choice in your browser&apos;s own
            storage, and some private-browsing modes refuse to let us write anything there. When
            that happens the opt-out still takes effect for the rest of your visit — nothing we do
            can quietly undo it — but there is nowhere to remember it, so you may need to make it
            again on a later visit. A browser sending Global Privacy Control needs no record at all:
            we read that signal fresh on every page.
          </p>
          <p className="text-[0.875rem] text-[#666] pb-[10px] leading-[1.5rem] font-[500]">
            We do not knowingly collect or sell the personal information of anyone under 16. We do
            not collect sensitive personal information beyond what is necessary to provide this
            website and our services, and we do not use it to infer characteristics about you.
          </p>
          <p className="text-[0.875rem] text-[#666] pb-[10px] leading-[1.5rem] font-[500]">
            <strong>Your rights.</strong> You have the right to: know what personal information we
            collect, use, and disclose, and to access it; delete personal information we collected
            from you; correct inaccurate personal information; opt out of the sharing of personal
            information for advertising, as described above — this right does apply here, and the
            footer link or a Global Privacy Control signal exercises it; limit the use of sensitive
            personal information; and not be discriminated against for exercising any of these
            rights, which means opting out does not change what this site offers you.
          </p>
          <p className="text-[0.875rem] text-[#666] pb-[10px] leading-[1.5rem] font-[500]">
            <strong>Opt-out preference signals (Global Privacy Control / Do Not Track).</strong>{' '}
            This site reads the Global Privacy Control (GPC) signal and treats it as an opt-out of
            advertising data sharing. The check runs before any Google tag loads, so a browser
            sending GPC never has advertising cookies set in the first place — there is nothing to
            undo afterwards. Because GPC is a statutory signal, this site does not override it: if
            your browser sends it, the opt-out stands even if you also press Accept. Do Not Track
            (DNT) is a separate, deprecated signal with no agreed meaning, and we do not act on it.
            GPC opts you out of sale and sharing, not of basic analytics: outside the EEA, the UK
            and Switzerland analytics cookies are set automatically, and any visitor, anywhere, can
            turn them off at any time via the Cookie Preferences link in the footer — we delete the
            cookies we set when you do. Session recording (Microsoft Clarity) and marketing (Meta
            Pixel) scripts never load unless you explicitly opt in.
          </p>
          <p className="text-[0.875rem] text-[#666] pb-[10px] leading-[1.5rem] font-[500]">
            <strong>Exercising your rights.</strong> Submit a request to {contact}. We will verify
            your request using information associated with your interactions with us, and you may
            use an authorized agent to submit a request on your behalf. We will respond within the
            timeframes California law requires.
          </p>

          {/* Section 10 */}
          <h2 className="text-[1.625rem] leading-[1.625rem] font-[700] text-[#333] mb-[10px]">
            <strong>10. Security Measures</strong>
          </h2>
          <p className="text-[0.875rem] text-[#666] pb-[10px] leading-[1.5rem] font-[500]">
            We implement a variety of security measures to maintain the safety of your personal
            information:
          </p>
          <ul className="list-inside list-disc space-y-[4px] pb-[1em]">
            <li className="text-[0.875rem] text-[#666] leading-[1.5rem] font-[500]">
              <strong>Secure Socket Layer (SSL) Technology:</strong> To encrypt sensitive
              information transmitted online.
            </li>
            <li className="text-[0.875rem] text-[#666] leading-[1.5rem] font-[500]">
              <strong>Access Controls:</strong> Limited access to your personal data to those
              employees, agents, contractors, and other third parties who have a business need to
              know.
            </li>
            <li className="text-[0.875rem] text-[#666] leading-[1.5rem] font-[500]">
              <strong>Regular Security Audits:</strong> To identify and address potential
              vulnerabilities.
            </li>
          </ul>
          <p className="text-[0.875rem] text-[#666] pb-[10px] leading-[1.5rem] font-[500] italic">
            However, please note that no method of transmission over the Internet or method of
            electronic storage is 100% secure.
          </p>

          {/* Section 11 */}
          <h2 className="text-[1.625rem] leading-[1.625rem] font-[700] text-[#333] mb-[10px]">
            <strong>11. Third-Party Links</strong>
          </h2>
          <p className="text-[0.875rem] text-[#666] pb-[10px] leading-[1.5rem] font-[500]">
            Our website may contain links to external sites that are not operated by us. We have no
            control over and assume no responsibility for the content, privacy policies, or
            practices of any third-party sites or services. We encourage you to review the Privacy
            Policy of every site you visit.
          </p>

          {/* Section 12 */}
          <h2 className="text-[1.625rem] leading-[1.625rem] font-[700] text-[#333] mb-[10px]">
            <strong>12. Children’s Privacy</strong>
          </h2>
          <p className="text-[0.875rem] text-[#666] pb-[10px] leading-[1.5rem] font-[500]">
            Protecting the privacy of young children is especially important:
          </p>
          <ul className="list-inside list-disc space-y-[4px] pb-[1em]">
            <li className="text-[0.875rem] text-[#666] leading-[1.5rem] font-[500]">
              <strong>Age Restrictions:</strong> Our services are not intended for individuals under
              the age of 13.
            </li>
            <li className="text-[0.875rem] text-[#666] leading-[1.5rem] font-[500]">
              <strong>Parental Consent:</strong> We do not knowingly collect personal information
              from children under 13 without parental consent. If you believe we might have any
              information from or about a child under 13, please contact us immediately.
            </li>
          </ul>

          {/* Section 13 */}
          <h2 className="text-[1.625rem] leading-[1.625rem] font-[700] text-[#333] mb-[10px]">
            <strong>13. International Data Transfers</strong>
          </h2>
          <p className="text-[0.875rem] text-[#666] pb-[10px] leading-[1.5rem] font-[500]">
            Your information may be transferred to—and maintained on—computers located outside of
            your state, province, country, or other governmental jurisdiction where data protection
            laws may differ:
          </p>
          <ul className="list-inside list-disc space-y-[4px] pb-[1em]">
            <li className="text-[0.875rem] text-[#666] leading-[1.5rem] font-[500]">
              <strong>Consent to Transfer:</strong> Your consent to this Privacy Policy followed by
              your submission of such information represents your agreement to that transfer.
            </li>
            <li className="text-[0.875rem] text-[#666] leading-[1.5rem] font-[500]">
              <strong>Compliance with Laws:</strong> We will take all steps reasonably necessary to
              ensure that your data is treated securely and in accordance with this Privacy Policy.
            </li>
          </ul>

          {/* Section 14 */}
          <h2 className="text-[1.625rem] leading-[1.625rem] font-[700] text-[#333] mb-[10px]">
            <strong>14. Changes to This Privacy Policy</strong>
          </h2>
          <p className="text-[0.875rem] text-[#666] pb-[10px] leading-[1.5rem] font-[500]">
            We may update our Privacy Policy from time to time:
          </p>
          <ul className="list-inside list-disc space-y-[4px] pb-[1em]">
            <li className="text-[0.875rem] text-[#666] leading-[1.5rem] font-[500]">
              <strong>Notification of Changes:</strong> Any changes will be posted on this page with
              an updated effective date.
            </li>
            <li className="text-[0.875rem] text-[#666] leading-[1.5rem] font-[500]">
              <strong>Review Periodically:</strong> We encourage users to frequently check this page
              for any changes to stay informed about how we are helping to protect the personal
              information we collect.
            </li>
          </ul>

          {/* Section 15 */}
          <h2 className="text-[1.625rem] leading-[1.625rem] font-[700] text-[#333] mb-[10px]">
            <strong>15. Contact Us</strong>
          </h2>
          <p className="text-[0.875rem] text-[#666] pb-[10px] leading-[1.5rem] font-[500]">
            If you have any questions about this Privacy Policy, please contact us:
          </p>
          <ul className="list-inside list-disc space-y-[4px] pb-[1em]">
            <li className="text-[0.875rem] text-[#666] leading-[1.5rem] font-[500]">
              <strong>Organization:</strong> {siteConfig.name}
            </li>
            <li className="text-[0.875rem] text-[#666] leading-[1.5rem] font-[500]">
              <strong>Email:</strong> <ContactEmail email={legal.email} className={link} />
            </li>
            {phone && (
              <li className="text-[0.875rem] text-[#666] leading-[1.5rem] font-[500]">
                <strong>Phone:</strong>{' '}
                <a href={`tel:${phone.tel}`} className={link}>
                  {phone.display}
                </a>
              </li>
            )}
            {hasContactLocation() && (
              <li className="text-[0.875rem] text-[#666] leading-[1.5rem] font-[500]">
                <strong>Location:</strong> <ContactLocation />
              </li>
            )}
          </ul>

          {/* Section 16 */}
          <h2 className="text-[1.625rem] leading-[1.625rem] font-[700] text-[#333] mb-[10px]">
            <strong>16. Additional Information</strong>
          </h2>

          {legal.name ? (
            <>
              <p className="text-[0.875rem] text-[#666] pb-[10px] leading-[1.5rem] font-[500]">
                <strong>16.1. Data Protection Officer</strong>
              </p>
              <p className="text-[0.875rem] text-[#666] pb-[10px] leading-[1.5rem] font-[500]">
                We have appointed a Data Protection Officer (DPO) responsible for overseeing
                questions in relation to this Privacy Policy:
              </p>
              <ul className="list-inside list-disc space-y-[4px] pb-[1em]">
                <li className="text-[0.875rem] text-[#666] leading-[1.5rem] font-[500]">
                  <strong>Contact DPO:</strong> {legal.name} {contact}
                </li>
              </ul>
            </>
          ) : (
            <>
              <p className="text-[0.875rem] text-[#666] pb-[10px] leading-[1.5rem] font-[500]">
                <strong>16.1. Privacy Contact</strong>
              </p>
              <p className="text-[0.875rem] text-[#666] pb-[10px] leading-[1.5rem] font-[500]">
                Questions about this Privacy Policy, or about how {siteConfig.name} handles your
                personal information, can be sent to {contact}.
              </p>
            </>
          )}

          <p className="text-[0.875rem] text-[#666] pb-[10px] leading-[1.5rem] font-[700] mt-[1.5em]">
            Your trust matters to us, and we are committed to protecting your personal information
            and using it responsibly.
          </p>
        </div>
      </div>
    </div>
  )
}
