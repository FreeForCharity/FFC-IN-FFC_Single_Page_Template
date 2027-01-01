import React from 'react'
import TeamMemberCard from '@/components/ui/TeamMemberCard'
import PendingNote from '@/components/ui/PendingNote'
import { configuredTeam } from '@/data/team'
import { teamSectionVisible } from '@/lib/section-visibility'
import { siteConfig } from '@/lib/site.config'

// Team members are sourced from src/data/team/*.json (aggregated in
// src/data/team.ts). To change the team, edit those JSON files — no need to
// touch this component. Each card renders an initials monogram (no photos) and
// links to the member's LinkedIn when one is provided. The first three members
// render in the top row and the remaining members in a second row.
/**
 * The section heading, "The <name> Team". A name that already starts with the
 * article keeps its own ("The Brain Injury Research Foundation Team", not
 * "The The Brain Injury ... Team"). Case-insensitive, and only the whole word:
 * "Theatre Guild" still becomes "The Theatre Guild Team".
 */
export function teamHeading(name: string): string {
  const trimmed = name.trim()
  return /^the\s/i.test(trimmed) ? `${trimmed} Team` : `The ${trimmed} Team`
}

const index = () => {
  // Self-hide when no member is configured. `team` is a fixed list of JSON
  // imports, so a fork that blanks those files (rather than removing entries)
  // leaves team.length non-zero; configuredTeam keeps only members with a
  // populated name, so the section renders nothing instead of empty cards.
  // A pending team (siteConfig.pending includes 'team') renders the heading and
  // a visible "awaiting information" placeholder instead — see PendingField.
  if (!teamSectionVisible()) return null

  const topRow = configuredTeam.slice(0, 3)
  const bottomRow = configuredTeam.slice(3)

  return (
    <div id="team" className="py-[50px]">
      <h2 className="w-[90%] max-w-[1280px] font-[400] text-[2.5rem] lg:text-[3rem] leading-[120%] tracking-[0] text-center mx-auto mb-[50px] faustina-font">
        {teamHeading(siteConfig.name)}
      </h2>

      {configuredTeam.length === 0 && (
        <PendingNote className="text-center text-[1.25rem] text-gray-700 lato-font" />
      )}
      <div className="w-[90%] mx-auto py-[40px]">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3  items-stretch justify-center mb-[50px] gap-[30px]">
          {topRow.map((member) => (
            <TeamMemberCard
              key={member.name}
              name={member.name}
              role={member.role}
              linkedinUrl={member.linkedinUrl}
            />
          ))}
        </div>
        {bottomRow.length > 0 && (
          // Wraps and centers, so a last row of one or two people sits in the
          // middle of the page instead of to one side.
          <div className="flex flex-wrap items-start justify-center mt-[40px] gap-[30px]">
            {bottomRow.map((member) => (
              <div key={member.name} className="w-full max-w-[388px] md:w-[calc(50%-15px)]">
                <TeamMemberCard
                  name={member.name}
                  role={member.role}
                  linkedinUrl={member.linkedinUrl}
                />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

export default index
