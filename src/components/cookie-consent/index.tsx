'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import Link from 'next/link'
import { analyticsConfig, isConfigured } from '@/lib/analytics.config'
import {
  updateGoogleConsent,
  hasSaleShareOptOut,
  subscribeSaleShareOptOut,
} from '@/lib/consent-mode'

// Tracking IDs live in src/lib/analytics.config.ts — edit them there.
const GA_MEASUREMENT_ID = analyticsConfig.gaMeasurementId
const META_PIXEL_ID = analyticsConfig.metaPixelId
const CLARITY_PROJECT_ID = analyticsConfig.clarityProjectId

// Define type for GTM dataLayer events
interface DataLayerEvent {
  event: string
  [key: string]: string | number | boolean | undefined
}

/**
 * A dataLayer write that deliberately carries NO `event` key.
 *
 * GTM merges dataLayer keys, so a push without `event` updates the variables
 * a container reads without firing any trigger. That is what the sale/share
 * opt-out needs: it has to correct the published `marketing_consent` mid-page
 * without re-firing `consent_update`, which would re-trigger every tag keyed
 * on that event and send a duplicate pageview from any whose conditions still
 * hold.
 *
 * `event?: never` rather than `event?: string`: this is not "an event where
 * the name is optional", it is the other kind of write, and keeping them
 * distinct is what stops a push that MEANT to name an event from compiling
 * silently without one.
 */
interface DataLayerValues {
  event?: never
  [key: string]: string | number | boolean | undefined
}

// Extend Window interface to include dataLayer and openCookiePreferences
declare global {
  interface Window {
    dataLayer: (DataLayerEvent | DataLayerValues)[]
    openCookiePreferences?: () => void
  }
}

// scriptString lives in @/lib/script-string so the GTM loader and this
// component cannot drift apart: the duplicate copies meant an escaping fix
// could land in one and not the other, and only one was ever tested.
// Re-exported here because existing tests and forks import it from this path.
import { scriptString } from '@/lib/script-string'
import { useDialogLightDismiss } from '@/lib/useDialogLightDismiss'

// Re-exported because existing tests and forks import it from this path.
export { scriptString }

interface CookiePreferences {
  necessary: boolean
  functional: boolean
  analytics: boolean
  marketing: boolean
}

export default function CookieConsent() {
  const [showBanner, setShowBanner] = useState(false)
  const [showPreferences, setShowPreferences] = useState(false)
  const [preferences, setPreferences] = useState<CookiePreferences>({
    necessary: true, // Always true, cannot be changed
    functional: true, // Always true, cannot be changed - includes Zeffy donation forms
    analytics: false,
    marketing: false,
  })
  const [savedPreferencesBackup, setSavedPreferencesBackup] =
    useState<CookiePreferences>(preferences)
  const dialogRef = useRef<HTMLDialogElement>(null)

  // Loads the direct GA4 tag. NOT gated on the analytics toggle: Google's
  // tags speak Consent Mode, so the bootstrap in src/lib/consent-mode.ts
  // gates their cookie STORAGE by region while the script itself loads on
  // every pageview (a visitor who has not opted in is measured via
  // cookieless pings only, in the EEA/UK/CH). With the shipped placeholder
  // ID this loader is inert — GTM delivers GA4 for fleet sites.
  const loadGoogleAnalytics = useCallback(() => {
    if (
      typeof window !== 'undefined' &&
      isConfigured(GA_MEASUREMENT_ID) &&
      !document.querySelector('script[src*="googletagmanager.com/gtag"]')
    ) {
      const gaScript = document.createElement('script')
      gaScript.async = true
      gaScript.src = `https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`
      document.head.appendChild(gaScript)

      const gaConfigScript = document.createElement('script')
      const secureFlag =
        typeof window !== 'undefined' && window.location.protocol === 'https:' ? ';Secure' : ''
      gaConfigScript.textContent = `
        window.dataLayer = window.dataLayer || [];
        function gtag(){dataLayer.push(arguments);}
        gtag('js', new Date());
        gtag('config', ${scriptString(GA_MEASUREMENT_ID)}, {
          'anonymize_ip': true,
          'cookie_flags': 'SameSite=Lax${secureFlag}'
        });
      `
      document.head.appendChild(gaConfigScript)
    }
  }, [])

  // The Meta Pixel does not speak Consent Mode, so it loads ONLY on an
  // explicit marketing grant — everywhere in the world.
  const loadMetaPixel = useCallback(() => {
    if (
      typeof window !== 'undefined' &&
      isConfigured(META_PIXEL_ID) &&
      !document.querySelector('script[src*="fbevents.js"]')
    ) {
      const fbScript = document.createElement('script')
      fbScript.textContent = `
        !function(f,b,e,v,n,t,s)
        {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
        n.callMethod.apply(n,arguments):n.queue.push(arguments)};
        if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
        n.queue=[];t=b.createElement(e);t.async=!0;
        t.src=v;s=b.getElementsByTagName(e)[0];
        s.parentNode.insertBefore(t,s)}(window, document,'script',
        'https://connect.facebook.net/en_US/fbevents.js');
        fbq('init', ${scriptString(META_PIXEL_ID)});
        fbq('track', 'PageView');
      `
      document.head.appendChild(fbScript)

      const fbNoScript = document.createElement('noscript')
      const img = document.createElement('img')
      img.height = 1
      img.width = 1
      img.style.display = 'none'
      img.src = `https://www.facebook.com/tr?id=${META_PIXEL_ID}&ev=PageView&noscript=1`
      fbNoScript.appendChild(img)
      document.body.appendChild(fbNoScript)
    }
  }, [])

  // Microsoft Clarity records sessions and does not speak Consent Mode, so
  // it loads ONLY on an explicit analytics grant — everywhere in the world.
  const loadMicrosoftClarity = useCallback(() => {
    if (
      typeof window !== 'undefined' &&
      isConfigured(CLARITY_PROJECT_ID) &&
      !document.querySelector('script[src*="clarity.ms"]')
    ) {
      const clarityScript = document.createElement('script')
      clarityScript.textContent = `
        (function(c,l,a,r,i,t,y){
          c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
          t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
          y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
        })(window, document, "clarity", "script", ${scriptString(CLARITY_PROJECT_ID)});
      `
      document.head.appendChild(clarityScript)
    }
  }, [])

  // A cookie can only be deleted by a request whose domain attribute
  // MATCHES the one it was set with. GA4 scopes `_ga` to the registrable
  // domain (e.g. `.example.org`) so it is readable across subdomains — on
  // `www.example.org`, expiring it with `domain=www.example.org` silently
  // does nothing and the visitor keeps the identifier they just asked us
  // to drop. Try every scope the cookie could plausibly hold: host-only,
  // plus every suffix of the hostname with 2+ labels, each with and
  // without a leading dot (a www-strip alone misses higher-level scopes
  // on subdomain-hosted deployments like app.charity.example.org).
  // Candidates that land on a public suffix (e.g. `co.uk`) are harmless
  // no-ops — browsers reject setting or expiring cookies there.
  const expireCookies = useCallback((names: string[]) => {
    const labels = window.location.hostname.split('.')
    const domains: string[] = []
    for (let i = 0; i <= labels.length - 2; i++) {
      const suffix = labels.slice(i).join('.')
      domains.push(suffix, `.${suffix}`)
    }

    names.forEach((name) => {
      const expiry = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;`
      // Host-only (no domain attribute).
      document.cookie = expiry
      domains.forEach((domain) => {
        document.cookie = `${expiry} domain=${domain};`
      })
    })
  }, [])

  // Every advertising cookie this site can be left holding, expired in one
  // place.
  //
  // Three call sites need this list -- the category deletion below, the
  // restore path when there is no banner record, and the window event that
  // carries an opt-out to tags that do not speak Consent Mode -- and each
  // used to carry its own `['_fbp', 'fr']`. Copilot found the consequence:
  // every copy was Meta's only, so an opt-out left Google's identifiers in
  // place while the policy said advertising cookies had been deleted.
  //
  // GOOGLE'S ARE SWEPT BY PREFIX, not enumerated. Which of `_gcl_aw`,
  // `_gcl_dc` and `_gcl_gb` exists depends on the click parameter that brought
  // the visitor, and `_gac_<property-id>` depends on the property configured,
  // so a hardcoded list goes stale without anything failing -- the same reason
  // the `_ga_*` sweep further down exists. The cookie policy names the same
  // families in prose.
  const expireAdvertisingCookies = useCallback(() => {
    // Meta's two only. `_gcl_au` was named here as well, and a mutation
    // removing it was detected by nothing: the `_gcl_` prefix sweep below
    // already catches that name, so the entry was redundant rather than
    // untested. Removed instead of given a test that would assert the sweep
    // twice. Meta's two stay named because neither prefix matches them.
    const names = ['_fbp', 'fr']

    if (typeof document !== 'undefined') {
      const regex = /(?:^|;\s*)((?:_gcl_|_gac_)[^=;\s]*)/g
      let match: RegExpExecArray | null
      while ((match = regex.exec(document.cookie)) !== null) {
        names.push(match[1])
      }
    }

    expireCookies(names)
  }, [expireCookies])

  // Deletes each NON-granted category's third-party cookies (analytics:
  // GA4 + Clarity; marketing: Meta Pixel). Called with no argument
  // (Decline All) it deletes every category. Deletion cannot depend on a
  // previously stored grant: this site granted storage outside the
  // EEA/UK/CH until recently, so a returning visitor may still carry a
  // `_ga` set under that permissive default and have no stored choice
  // to withdraw — and
  // a visitor who keeps analytics but drops marketing must not have their
  // `_ga` client id wiped on every pageview.
  const deleteTrackingCookies = useCallback(
    (prefs?: CookiePreferences) => {
      const deleteAnalytics = !prefs || !prefs.analytics
      // A sale/share opt-out (footer control, GPC, or a child-directed site)
      // forces the marketing cookies out regardless of the banner's marketing
      // toggle: it is a statutory right, and it outranks an earlier accept.
      const deleteMarketing = !prefs || !prefs.marketing || hasSaleShareOptOut()

      if (deleteAnalytics) {
        expireCookies(['_ga', '_gid', '_clck', '_clsk'])

        // Dynamically delete all cookies matching _ga_* (e.g., _ga_G-XXXXXXXXXX)
        if (typeof document !== 'undefined') {
          const regex = /(?:^|;\s*)(_ga_[^=;\s]*)/g
          const cookieStr = document.cookie
          const found: string[] = []
          let match: RegExpExecArray | null
          while ((match = regex.exec(cookieStr)) !== null) {
            found.push(match[1])
          }
          expireCookies(found)
        }
      }

      if (deleteMarketing) {
        expireAdvertisingCookies()
      }
    },
    [expireCookies, expireAdvertisingCookies]
  )

  const applyConsent = useCallback(
    (prefs: CookiePreferences) => {
      // Set a cookie to indicate consent status with Secure flag (only on HTTPS)
      const cookieValue = JSON.stringify(prefs)
      const secureFlag =
        typeof window !== 'undefined' && window.location.protocol === 'https:' ? '; Secure' : ''
      document.cookie = `cookie-consent=${encodeURIComponent(cookieValue)}; path=/; max-age=31536000; SameSite=Lax${secureFlag}`

      // Delete each non-granted category's cookies on EVERY apply — not
      // only on withdrawal of a stored grant, because cookies set under
      // this site's earlier permissive default outlive that default.
      // `adsDenied` is in the CONDITION, not only inside
      // deleteTrackingCookies, and that matters: an opted-out visitor whose
      // stored choice is accept-everything has both categories granted, so
      // without it this branch never runs and the Pixel keeps its cookies.
      // The clause was first added inside the helper alone, where it was
      // unreachable for exactly that visitor — a mutation run found it inert.
      // The opt-out, read once for the value this apply publishes.
      //
      // It is NOT the only read: deleteTrackingCookies and the Meta loader
      // below call hasSaleShareOptOut() themselves, and an earlier version of
      // this comment claimed otherwise -- it said "ONE read for the whole
      // apply" when there were four. What makes those reads safe is that the
      // helper LATCHES an observed opt-out for the session, so a later read
      // can never be less restrictive than this one; threading a snapshot
      // through every call site would have had to be remembered at each new
      // one. Reported by Copilot, who read the claim against the code.
      const adsDenied = hasSaleShareOptOut()

      if (!prefs.analytics || !prefs.marketing || adsDenied) {
        deleteTrackingCookies(prefs)
      }

      // Google Consent Mode `update`: runs on every banner interaction AND
      // every stored-choice restore. This is what gates the Google tags'
      // cookie storage — the tags themselves load regardless (see
      // src/lib/consent-mode.ts for the regional defaults they start from:
      // denied in the EEA/UK/CH, analytics and Ad Grants signals granted
      // elsewhere unless the visitor has opted out of sale/sharing).
      //
      // Queued BEFORE the custom `consent_update` event pushed below: both
      // writes land in the same dataLayer queue and GTM processes it in order,
      // so a container trigger keyed on that event would otherwise evaluate
      // consent state before this choice had been applied. The ordering case
      // in this repo's test suite fails if the two are swapped.
      updateGoogleConsent(prefs, { adsDenied })

      // Push consent update to GTM dataLayer
      if (typeof window !== 'undefined') {
        window.dataLayer = window.dataLayer || []
        window.dataLayer.push({
          event: 'consent_update',
          functional_consent: prefs.functional ? 'granted' : 'denied',
          analytics_consent: prefs.analytics ? 'granted' : 'denied',
          // The EFFECTIVE state, not the raw preference. A sale/share opt-out
          // -- footer control, GPC, or a child-directed site -- denies
          // advertising regardless of what the banner's marketing toggle says,
          // and this event is documented for container tags to key on. Until
          // this read `prefs.marketing`, an opted-out visitor who had earlier
          // accepted marketing had 'granted' republished on every pageview,
          // and any GTM tag trusting it fired: the opt-out was honoured for
          // Google tags via Consent Mode and discarded for everything else.
          //
          // `analytics_consent` is deliberately NOT gated the same way. The
          // opt-out is of sale/sharing for advertising; first-party analytics
          // is a separate choice the visitor still holds, and denying it here
          // would withdraw consent they never withdrew.
          marketing_consent: prefs.marketing && !adsDenied ? 'granted' : 'denied',
        })
      }

      // The direct GA4 tag loads regardless of the choice (Consent Mode
      // gates its storage, not its loading) — but only AFTER the consent
      // update above, so a stored choice is already in the dataLayer when
      // the GA queue replays. The bootstrap denies in the EEA/UK/CH, so
      // loading first no longer risks a cookie-based hit ahead of a stored
      // denial; it would instead cost a returning GRANTER their opening
      // hit, sent cookieless before the grant applied.
      loadGoogleAnalytics()

      // Non-Google scripts do not speak Consent Mode, so they stay gated
      // on an explicit grant — the same standard the bootstrap already
      // applies to the Google tags.
      if (prefs.analytics) {
        loadMicrosoftClarity()
      }
      // The Pixel does NOT speak Consent Mode, so denying ad_storage does
      // nothing to it. It has to be gated here, by hand, or the footer
      // control would claim advertising sharing is off while Meta kept
      // receiving PageView data on every later page. This is also what makes
      // the child-directed guarantee true for non-Google tags:
      // hasSaleShareOptOut() returns true whenever that knob is set.
      if (prefs.marketing && !hasSaleShareOptOut()) {
        loadMetaPixel()
      }
    },
    [deleteTrackingCookies, loadGoogleAnalytics, loadMetaPixel, loadMicrosoftClarity]
  )

  // Helper to load preferences from localStorage and update state
  const loadPreferencesFromLocalStorage = useCallback(
    (showBannerIfMissing = true) => {
      // A sale/share opt-out is a statutory right and does not depend on a
      // banner record existing. Before this, a visitor sending GPC whose
      // stored choice had been cleared -- or whose storage could not be read
      // -- had Google's advertising signals denied by the bootstrap and kept
      // the Meta Pixel's `_fbp`/`fr` cookies, because every missing-choice
      // branch below returns without running any cleanup. The policy says an
      // opt-out deletes those cookies, so it has to.
      //
      // At the top rather than in the branches: there are several ways to
      // reach "no usable preferences" (no record, unparseable JSON, failed
      // validation, storage throwing) and a fix placed in one of them is a
      // fix the next one will not have. Expiring a cookie is idempotent, so
      // doing it on the stored-choice path as well costs nothing.
      //
      // ANALYTICS COOKIES ARE NOT TOUCHED. This is an opt-out of sale and
      // sharing for advertising, not a withdrawal of analytics consent.
      if (hasSaleShareOptOut()) {
        expireAdvertisingCookies()

        // And publish the denial for container tags, from the first pageview.
        //
        // Before this, a visitor with no stored banner choice -- including
        // every first visit to a child-directed site -- had nothing on the
        // dataLayer for a GTM tag to key on until they touched the banner, so
        // the only thing carrying the denial was Consent Mode, which a
        // container tag need not speak. Reported by Copilot.
        //
        // No `event` key, as with the mid-page correction: GTM merges
        // dataLayer keys, so the variable becomes available without firing a
        // trigger on a page where no consent decision has been made.
        if (typeof window !== 'undefined') {
          window.dataLayer = window.dataLayer || []
          window.dataLayer.push({ marketing_consent: 'denied' })
        }
      }

      try {
        const consent = localStorage.getItem('cookie-consent')
        if (!consent) {
          if (showBannerIfMissing) setShowBanner(true)
          return
        }
        let savedPreferences: CookiePreferences
        try {
          savedPreferences = JSON.parse(consent)
        } catch {
          if (showBannerIfMissing) setShowBanner(true)
          return
        }

        // Validate the structure (functional is optional for backward compatibility)
        if (
          typeof savedPreferences === 'object' &&
          savedPreferences !== null &&
          typeof savedPreferences.necessary === 'boolean' &&
          typeof savedPreferences.analytics === 'boolean' &&
          typeof savedPreferences.marketing === 'boolean'
        ) {
          // Ensure functional is always true (for backward compatibility with old saved preferences)
          // Create a new object to avoid mutation
          const updatedPreferences: CookiePreferences = {
            ...savedPreferences,
            functional: true,
          }
          setPreferences(updatedPreferences)
          setSavedPreferencesBackup(updatedPreferences)
          applyConsent(updatedPreferences)
        } else {
          // Invalid data, show banner again
          if (showBannerIfMissing) setShowBanner(true)
        }
      } catch {
        // If localStorage is unavailable or data is corrupted, show banner
        if (showBannerIfMissing) setShowBanner(true)
      }
    },
    [applyConsent, expireAdvertisingCookies]
  )

  const handleCancelPreferences = useCallback(() => {
    // Restore the backed-up preferences
    setPreferences(savedPreferencesBackup)
    setShowPreferences(false)
  }, [savedPreferencesBackup])

  // Initialize state from localStorage on mount - this is the correct pattern for hydration
  useEffect(() => {
    // Expose method to window for reopening preferences from other components
    window.openCookiePreferences = () => {
      setShowBanner(true)
      setShowPreferences(true)
      loadPreferencesFromLocalStorage(false)
    }

    // Check if user has already made a choice with error handling.
    // ORDER MATTERS: a stored choice is restored and applied FIRST (its
    // gtag consent update lands in the dataLayer inside applyConsent,
    // which then loads GA itself), and only THEN is the GA4 loader called
    // directly — that call is for the no-stored-choice case and is an
    // idempotent no-op when applyConsent already ran. With the bootstrap
    // denying regionally, loading GA before the restore no longer risks a
    // cookie-based hit ahead of a stored denial — it would cost a
    // returning GRANTER their opening hit, sent cookieless before the
    // stored grant applied.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadPreferencesFromLocalStorage(true)

    // The Google tags load on EVERY pageview — including a first visit
    // where the banner is still showing — because Consent Mode gates their
    // cookie use, not their loading. GTM loads unconditionally from the
    // root layout; the direct GA4 loader is inert until a real measurement
    // ID replaces the placeholder in src/lib/analytics.config.ts.
    loadGoogleAnalytics()

    // The footer's "Do Not Sell or Share" control reaches the non-Google tags
    // through this event. Consent Mode governs Google only, so without it the
    // control would deny ad_storage while the Meta Pixel carried on with the
    // cookies it had already set.
    //
    // What this does NOT claim: a Pixel already executing in this page cannot
    // be unloaded. Expiring its cookies and refusing to load it again is the
    // most a client-side control can honestly do, and the policy text says so
    // rather than promising more.
    const onSaleShareOptOut = () => {
      expireAdvertisingCookies()

      // applyConsent published the pre-opt-out `marketing_consent`, and for an
      // opt-out that happens DURING this page nothing republishes it: a GTM
      // container reading that variable would go on seeing 'granted' until the
      // next navigation re-ran applyConsent.
      //
      // Pushed with NO `event` key on purpose. GTM merges dataLayer keys, so
      // this corrects the variable without firing a second `consent_update`.
      // Re-firing it would re-trigger every tag keyed on that event, and any
      // whose conditions still hold -- an analytics tag, for a visitor who
      // consented to analytics -- would send a duplicate pageview. Fixing a
      // privacy defect must not buy a measurement one.
      if (typeof window !== 'undefined') {
        window.dataLayer = window.dataLayer || []
        window.dataLayer.push({ marketing_consent: 'denied' })
      }
    }
    const unsubscribe = subscribeSaleShareOptOut(onSaleShareOptOut)

    // Cleanup function to remove the window method
    return () => {
      delete window.openCookiePreferences
      unsubscribe()
    }
  }, [loadPreferencesFromLocalStorage, loadGoogleAnalytics, expireAdvertisingCookies])

  // Open the preferences as a native modal dialog (Modern Web Guidance:
  // ui-components/dialog). showModal() makes the page behind inert, moves
  // focus into the dialog, handles Escape and returns focus on close, so no
  // hand-written focus trap or Escape listener is needed.
  useEffect(() => {
    const dialog = dialogRef.current
    if (showPreferences && dialog && !dialog.open) {
      dialog.showModal()
    }
  }, [showPreferences])

  // Every close that is not "Save" (Escape, back gesture, backdrop click,
  // Cancel) discards unsaved toggles, exactly as Cancel always did.
  const handleDialogClose = useCallback(
    (event: React.SyntheticEvent<HTMLDialogElement>) => {
      const dialog = event.currentTarget
      const saved = dialog.returnValue === 'save'
      dialog.returnValue = ''
      if (!saved) handleCancelPreferences()
    },
    [handleCancelPreferences]
  )

  // Backdrop-click fallback for browsers without <dialog closedby="any">.
  const lightDismiss = useDialogLightDismiss(dialogRef)

  const handleAcceptAll = () => {
    const allAccepted: CookiePreferences = {
      necessary: true,
      functional: true,
      analytics: true,
      marketing: true,
    }
    setPreferences(allAccepted)
    try {
      localStorage.setItem('cookie-consent', JSON.stringify(allAccepted))
    } catch (e) {
      // If localStorage is unavailable, continue anyway
      console.warn('Unable to save preferences to localStorage:', e)
    }
    applyConsent(allAccepted)
    setSavedPreferencesBackup(allAccepted)
    setShowBanner(false)
  }

  const handleDeclineAll = () => {
    const onlyNecessary: CookiePreferences = {
      necessary: true,
      functional: true, // Functional cookies (Zeffy) are always enabled for donations
      analytics: false,
      marketing: false,
    }
    setPreferences(onlyNecessary)
    try {
      localStorage.setItem('cookie-consent', JSON.stringify(onlyNecessary))
    } catch (e) {
      // If localStorage is unavailable, continue anyway
      console.warn('Unable to save preferences to localStorage:', e)
    }

    applyConsent(onlyNecessary)
    setSavedPreferencesBackup(onlyNecessary)
    setShowBanner(false)
  }

  const handleSavePreferences = () => {
    try {
      localStorage.setItem('cookie-consent', JSON.stringify(preferences))
    } catch (e) {
      // If localStorage is unavailable, continue anyway
      console.warn('Unable to save preferences to localStorage:', e)
    }
    applyConsent(preferences)
    setSavedPreferencesBackup(preferences)
    // Close the native dialog first so the browser restores focus; the
    // 'save' return value tells the close handler not to discard changes.
    dialogRef.current?.close('save')
    setShowBanner(false)
    setShowPreferences(false)
  }

  const handleShowPreferences = () => {
    // Backup current preferences in case user cancels
    setSavedPreferencesBackup(preferences)
    setShowPreferences(true)
  }

  if (!showBanner) {
    return null
  }

  if (showPreferences) {
    return (
      <dialog
        ref={dialogRef}
        // closedby="any": click outside to close, natively where supported.
        {...{ closedby: 'any' }}
        aria-labelledby="cookie-preferences-title"
        onClose={handleDialogClose}
        {...lightDismiss}
        className="m-auto p-0 bg-white rounded-lg shadow-2xl max-w-2xl w-[calc(100%-2rem)] max-h-[90vh] overflow-y-auto"
      >
        <div>
          <div className="p-6">
            <h2 id="cookie-preferences-title" className="text-2xl font-bold text-gray-900 mb-4">
              Cookie Preferences
            </h2>
            <p className="text-gray-600 mb-6">
              We use cookies to enhance your browsing experience and analyze our traffic. You can
              choose which types of cookies you allow.
            </p>

            {/* Necessary Cookies */}
            <div className="mb-6 p-4 bg-gray-50 rounded-lg">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-lg font-semibold text-gray-900">Necessary Cookies</h3>
                <div className="flex items-center">
                  <input
                    type="checkbox"
                    checked={preferences.necessary}
                    disabled
                    className="w-5 h-5 text-blue-600 bg-gray-300 rounded cursor-not-allowed"
                  />
                  <span className="ml-2 text-sm text-gray-500">Always Active</span>
                </div>
              </div>
              <p className="text-sm text-gray-600">
                These cookies are essential for the website to function properly. They enable basic
                features like page navigation and access to secure areas. The website cannot
                function properly without these cookies.
              </p>
            </div>

            {/* Functional Cookies */}
            <div className="mb-6 p-4 bg-gray-50 rounded-lg">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-lg font-semibold text-gray-900">Functional Cookies</h3>
                <div className="flex items-center">
                  <input
                    type="checkbox"
                    checked={preferences.functional}
                    disabled
                    className="w-5 h-5 text-blue-600 bg-gray-300 rounded cursor-not-allowed"
                  />
                  <span className="ml-2 text-sm text-gray-500">Always Active</span>
                </div>
              </div>
              <p className="text-sm text-gray-600 mb-2">
                These cookies enable enhanced functionality and features that are essential for our
                core services. This includes our donation processing and application form systems
                which require cookies to function properly.
              </p>
              <p className="text-xs text-gray-500">
                Services: Zeffy (Donation Processing), Microsoft Forms (Application Forms - may
                include HubSpot analytics)
              </p>
            </div>

            {/* Analytics Cookies */}
            <div className="mb-6 p-4 bg-gray-50 rounded-lg">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-lg font-semibold text-gray-900">Analytics Cookies</h3>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={preferences.analytics}
                    onChange={(e) =>
                      setPreferences({ ...preferences, analytics: e.target.checked })
                    }
                    // Announced as an on/off switch, matching how it looks
                    // (Modern Web Guidance: forms/switch).
                    role="switch"
                    className="sr-only peer"
                    aria-label="Enable analytics cookies"
                  />
                  <div className="w-11 h-6 bg-gray-300 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                </label>
              </div>
              <p className="text-sm text-gray-600 mb-2">
                These cookies help us understand how visitors interact with our website by
                collecting and reporting information anonymously. We use Google Analytics and
                Microsoft Clarity.
              </p>
              <p className="text-xs text-gray-500">Services: Google Analytics, Microsoft Clarity</p>
            </div>

            {/* Marketing Cookies */}
            <div className="mb-6 p-4 bg-gray-50 rounded-lg">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-lg font-semibold text-gray-900">Marketing Cookies</h3>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={preferences.marketing}
                    onChange={(e) =>
                      setPreferences({ ...preferences, marketing: e.target.checked })
                    }
                    // Announced as an on/off switch, matching how it looks
                    // (Modern Web Guidance: forms/switch).
                    role="switch"
                    className="sr-only peer"
                    aria-label="Enable marketing cookies"
                  />
                  <div className="w-11 h-6 bg-gray-300 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                </label>
              </div>
              <p className="text-sm text-gray-600 mb-2">
                These cookies are used to track visitors across websites. The intention is to
                display ads that are relevant and engaging for the individual user.
              </p>
              <p className="text-xs text-gray-500">Services: Meta Pixel (Facebook)</p>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 mt-6">
              <button
                onClick={handleSavePreferences}
                className="flex-1 px-6 py-3 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition-colors"
              >
                Save Preferences
              </button>
              <button
                onClick={() => dialogRef.current?.close()}
                className="flex-1 px-6 py-3 bg-gray-200 text-gray-700 rounded-lg font-semibold hover:bg-gray-300 transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      </dialog>
    )
  }

  return (
    <div
      className="fixed bottom-0 left-0 right-0 z-50 bg-white border-t-2 border-gray-200 shadow-2xl"
      role="region"
      aria-label="Cookie consent notice"
    >
      <div className="max-w-7xl mx-auto p-4 sm:p-6">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex-1">
            <h3 className="text-lg font-bold text-gray-900 mb-2">We Value Your Privacy</h3>
            <p className="text-sm text-gray-600 mb-3">
              We use cookies to improve your experience on our site, analyze traffic, and enable
              certain features. By clicking &quot;Accept All&quot;, you consent to our use of
              cookies for analytics and marketing purposes. You can manage your preferences or
              decline non-essential cookies.
            </p>
            <div className="flex items-center gap-4 text-xs text-gray-500">
              <Link href="/privacy-policy" className="text-blue-600 underline">
                Privacy Policy
              </Link>
              <Link href="/cookie-policy" className="text-blue-600 underline">
                Cookie Policy
              </Link>
            </div>
          </div>
          <div className="flex flex-col sm:flex-row gap-2 w-full md:w-auto">
            <button
              onClick={handleDeclineAll}
              className="px-6 py-2.5 bg-gray-200 text-gray-700 rounded-lg font-semibold hover:bg-gray-300 transition-colors text-sm whitespace-nowrap"
            >
              Decline All
            </button>
            <button
              onClick={handleShowPreferences}
              className="px-6 py-2.5 bg-gray-200 text-gray-700 rounded-lg font-semibold hover:bg-gray-300 transition-colors text-sm whitespace-nowrap"
            >
              Customize
            </button>
            <button
              onClick={handleAcceptAll}
              className="px-6 py-2.5 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition-colors text-sm whitespace-nowrap"
            >
              Accept All
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
