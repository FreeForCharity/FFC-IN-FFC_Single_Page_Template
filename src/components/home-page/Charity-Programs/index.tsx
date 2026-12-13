import React from 'react'
import { configuredPrograms } from '@/data/programs'
import { charityProgramsSectionVisible } from '@/lib/section-visibility'

// The charity's own programs (src/data/programs.ts). Hidden when the list is
// empty, so a site never shows an empty heading, and on the supporting
// organization's own site, which has its own #programs block.
const CharityPrograms = () => {
  if (!charityProgramsSectionVisible()) return null
  return (
    <section id="programs" aria-labelledby="charity-programs-heading" className="py-[52px]">
      <div className="w-[90%] mx-auto max-w-[1280px]">
        <h2
          id="charity-programs-heading"
          className="font-[400] text-[2.5rem] lg:text-[3rem] leading-[100%] tracking-[0] text-center mb-[50px] faustina-font"
        >
          Our Programs
        </h2>
        <ul className="grid gap-8 md:grid-cols-3">
          {configuredPrograms.map((program) => (
            <li
              key={program.title}
              className="rounded-lg border border-[#2B627B]/30 bg-white p-8 shadow-sm"
            >
              <h3 className="mb-4 text-[1.625rem] font-[600] leading-[120%] lato-font">
                {program.title}
              </h3>
              <p className="text-[1.125rem] leading-[150%] lato-font">{program.description}</p>
            </li>
          ))}
        </ul>
      </div>
      <div className="w-[95%] mt-[80px] mx-auto border border-[#2B627B]"></div>
    </section>
  )
}

export default CharityPrograms
