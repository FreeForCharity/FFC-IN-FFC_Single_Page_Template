/**
 * "Manage this site": the FFC footer link that tells a charity's team how to
 * change their website.
 *
 * The link goes to the site's own GitHub repository, at the README section
 * `## Manage this site`, which points site owners (the charity's staff and
 * board) and site managers (volunteers) at the AI setup and training on
 * ffcadmin.org. Part of the FFC footer standard since 2026-12-13.
 *
 * The repository comes from `siteConfig.repository` when a fork sets it, and
 * otherwise from the build: GitHub Actions sets GITHUB_REPOSITORY, which
 * next.config.ts passes through as NEXT_PUBLIC_GITHUB_REPOSITORY. A local
 * build with neither renders no link rather than a wrong one.
 */

export const MANAGE_THIS_SITE_ANCHOR = 'manage-this-site'
export const MANAGE_THIS_SITE_TEXT = 'Manage this site'

const OWNER_AND_REPO = /^[A-Za-z0-9-]{1,39}\/[A-Za-z0-9._-]{1,100}$/

/** The link for `owner/repo`, or null when there is no valid repository. */
export function manageThisSiteHref(
  repository: string | undefined = process.env.NEXT_PUBLIC_GITHUB_REPOSITORY
): string | null {
  const repo = (repository ?? '').trim()
  if (!OWNER_AND_REPO.test(repo)) return null
  return `https://github.com/${repo}#${MANAGE_THIS_SITE_ANCHOR}`
}
