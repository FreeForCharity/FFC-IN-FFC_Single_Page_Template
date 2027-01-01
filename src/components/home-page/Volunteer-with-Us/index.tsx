import React from 'react'
import Image from 'next/image'
import { assetPath } from '@/lib/assetPath'
import PendingNote from '@/components/ui/PendingNote'
import { isPending, siteConfig, volunteerHref } from '@/lib/site.config'

const index = () => {
  const href = volunteerHref()
  const hasLink = /^https:/i.test(href) || siteConfig.contactEmail.trim() !== ''
  return (
    <div id="volunteer" className="bg-[#2A6682] py-[40px]">
      <div className="w-[90%] mx-auto lg:px-[20px]">
        <h2 className="mt-[2px] mb-[42px] pb-[10px] text-[1.875rem] md:text-[3rem] font-[400] leading-[2.875rem] text-center text-white faustina-font">
          Volunteer with Us
        </h2>
        <p className="mb-[13px] w-[85%] mx-auto font-[500] text-[1.25rem] leading-[1.875rem] text-center text-white lato-font">
          Your time and skills can create a lasting impact. Whether you&apos;re assisting with
          outreach, providing technical expertise, or supporting our programs, your contributions
          are invaluable to our mission.
        </p>
        {/* The email fallback needs an address to write to: with no volunteer
            URL and no contact email (e.g. both pending) there is no link. */}
        {hasLink && (
          <a
            href={href}
            {...(/^https:/i.test(href) ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
            className="w-[216px] h-[62px] top-[261px] left-[611px] rounded-[27px] 
             flex items-center justify-center px-[32px] py-[18px] gap-[10px] 
             text-[#113563] mx-auto mt-[30px] bg-white text-[1.25rem] font-[400] font-sans text-center lato-font"
          >
            Volunteer
          </a>
        )}
        {/* Say what the button does when it opens the visitor's email app. */}
        {hasLink && /^mailto:/i.test(href) && (
          <p className="mt-[16px] text-center text-[1.125rem] text-white lato-font">
            This button opens an email to us.
          </p>
        )}
        {/* The charity's volunteer page is still to come: say so, as plain
            text, next to the email fallback (see PendingField). */}
        {isPending('volunteerUrl') && (
          <PendingNote className="mt-[16px] text-center text-[1.125rem] text-white lato-font" />
        )}

        <Image
          src={assetPath('/Images/Volunteer-with-Us.webp')}
          alt=""
          width={1083}
          height={607}
          className="mx-auto mt-[40px] rounded-[20px]"
          loading="lazy"
        ></Image>
      </div>
    </div>
  )
}

export default index
