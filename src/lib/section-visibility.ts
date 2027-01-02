import { contactFormReasons, isPending, isSupportingOrgSite, siteConfig } from '@/lib/site.config'
import { configuredTeam } from '@/data/team'
import { configuredPrograms } from '@/data/programs'
import { results } from '@/data/results'
import { configuredTestimonials, type Testimonial } from '@/data/testimonials'

/**
 * Self-hide predicates for the home-page sections whose copy is about the
 * supporting organization itself rather than about the site's own charity.
 *
 * Each section and every link to its #anchor (header, footer, hero) key off the
 * SAME predicate, so a hidden section never leaves a dead link behind.
 *
 * `sections.show*` stays the per-site switch. On top of it, these sections
 * render only on the supporting organization's own site: their copy states the
 * supporter's programs, endowment and FAQ answers in the first person ("our
 * domain program", "our EIN is ..."), so on a charity's site they would make
 * the supporter's claims in the charity's name. A provisioned charity site gets
 * that for free — setting `siteConfig.name` is enough — instead of depending on
 * someone remembering to flip three flags.
 */

/** FFC's own three-program (Domains / Hosting / Consulting) block. */
export function programsSectionVisible(): boolean {
  return siteConfig.sections.showPrograms && isSupportingOrgSite()
}

/**
 * The charity's own programs (src/data/programs.ts), shown when at least one
 * has a title. Uses the same #programs anchor as the supporting organization's
 * block, which never renders on a charity's site.
 */
export function charityProgramsSectionVisible(): boolean {
  return configuredPrograms.length > 0 && !programsSectionVisible()
}

/** Any programs section, for the #programs nav links. */
export function anyProgramsSectionVisible(): boolean {
  return programsSectionVisible() || charityProgramsSectionVisible()
}

/** FFC Endowment feature cards. */
export function endowmentSectionVisible(): boolean {
  return siteConfig.sections.showEndowment && isSupportingOrgSite()
}

/** The FAQ section and its FAQPage JSON-LD, whose answers are FFC's. */
export function faqSectionVisible(): boolean {
  return isSupportingOrgSite()
}

/**
 * The Team section and its #team nav links: shown when at least one member has
 * a populated name, or while the team is pending (the section then renders the
 * "awaiting information" placeholder instead of cards — see `PendingField`).
 */
export function teamSectionVisible(): boolean {
  return configuredTeam.length > 0 || isPending('team')
}

/**
 * The contact form and its #contact nav links: shown when `contactForm` is
 * switched on with a title and at least one reason, and there is an address to
 * write to, or one is still awaiting the charity (the section then shows the
 * placeholder instead of the form — see `PendingField`).
 */
export function contactFormSectionVisible(): boolean {
  const form = siteConfig.contactForm
  if (!form?.show || !form.title.trim() || contactFormReasons().length === 0) return false
  return siteConfig.contactEmail.trim() !== '' || isPending('email')
}

/**
 * The Results section: shown when it has stats, unless those stats are the
 * supporting organization's own numbers (`results.supportingOrgOnly`) and this
 * is not its site. A charity site therefore never presents FFC's results as
 * its own, and shows the section as soon as it supplies results of its own.
 */
export function resultsSectionVisible(): boolean {
  if (results.stats.length === 0) return false
  return !results.supportingOrgOnly || isSupportingOrgSite()
}

/**
 * The testimonials this site renders: every complete entry, minus the ones
 * about the supporting organization itself (`supportingOrgOnly`) on any site
 * but its own. The section self-hides when this is empty.
 */
export function visibleTestimonials(): Testimonial[] {
  const own = isSupportingOrgSite()
  return configuredTestimonials.filter((t) => own || !t.supportingOrgOnly)
}
