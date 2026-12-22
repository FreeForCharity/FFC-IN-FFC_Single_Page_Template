import React from 'react'
import { render, screen } from '@testing-library/react'
import Footer from '../../src/components/footer'
import { manageThisSiteHref } from '../../src/lib/manage-this-site'

// The "How to edit this site" footer link (FFC footer standard, 2026-12-13) goes
// to the site's own repository README section.
describe('How to edit this site', () => {
  const saved = process.env.NEXT_PUBLIC_GITHUB_REPOSITORY
  afterEach(() => {
    if (saved === undefined) delete process.env.NEXT_PUBLIC_GITHUB_REPOSITORY
    else process.env.NEXT_PUBLIC_GITHUB_REPOSITORY = saved
  })

  it('builds the README anchor URL for owner/repo', () => {
    expect(manageThisSiteHref('FreeForCharity/FFC-EX-example.org')).toBe(
      'https://github.com/FreeForCharity/FFC-EX-example.org#how-to-edit-this-site'
    )
  })

  it('returns null for a missing or malformed repository', () => {
    for (const bad of ['', '  ', 'no-slash', 'a/b/c', 'x"/><script>', 'owner/re po']) {
      expect(manageThisSiteHref(bad)).toBeNull()
    }
  })

  it('renders the footer link from the build repository', () => {
    process.env.NEXT_PUBLIC_GITHUB_REPOSITORY = 'FreeForCharity/FFC-EX-example.org'
    render(<Footer />)
    const link = screen.getByRole('link', { name: 'How to edit this site' })
    expect(link).toHaveAttribute(
      'href',
      'https://github.com/FreeForCharity/FFC-EX-example.org#how-to-edit-this-site'
    )
  })

  it('renders no link when the repository is unknown', () => {
    delete process.env.NEXT_PUBLIC_GITHUB_REPOSITORY
    render(<Footer />)
    expect(screen.queryByRole('link', { name: 'How to edit this site' })).toBeNull()
  })
})
