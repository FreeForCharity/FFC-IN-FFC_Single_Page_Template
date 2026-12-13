import React from 'react'
import { render, screen } from '@testing-library/react'
import CharityPrograms from '@/components/home-page/Charity-Programs'
import Header from '@/components/header'
import { configuredPrograms } from '@/data/programs'
jest.mock('@/data/programs', () => {
  const programs = [
    { title: 'Weekly Food Pantry', description: 'Groceries for families every Saturday morning.' },
    { title: 'School Backpacks', description: 'Backpacks of weekend meals for students.' },
  ]
  return { programs, configuredPrograms: programs }
})

import { asCharitySite, asSupporterSite, restoreSiteConfig } from '../../helpers/site-identity'

describe("Charity-Programs (the charity's own programs)", () => {
  afterEach(restoreSiteConfig)

  it('lists every configured program with its description under #programs', () => {
    asCharitySite()
    const { container } = render(<CharityPrograms />)
    expect(container.querySelector('#programs')).not.toBeNull()
    expect(screen.getByRole('heading', { level: 2, name: 'Our Programs' })).toBeInTheDocument()
    for (const program of configuredPrograms) {
      expect(screen.getByRole('heading', { level: 3, name: program.title })).toBeInTheDocument()
      expect(screen.getByText(program.description)).toBeInTheDocument()
    }
  })

  it('links Programs from the header on a charity site', () => {
    asCharitySite()
    render(<Header />)
    expect(screen.getAllByText('Programs').length).toBeGreaterThan(0)
  })

  it("stays hidden on the supporting organization's own site, which has its own block", () => {
    asSupporterSite()
    const { container } = render(<CharityPrograms />)
    expect(container.querySelector('#programs')).toBeNull()
  })
})
