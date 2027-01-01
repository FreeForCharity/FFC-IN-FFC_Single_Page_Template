import React from 'react'
import Image from 'next/image'
import { assetPath } from '@/lib/assetPath'
import { cardDescription, isSupportingOrgSite, siteConfig } from '@/lib/site.config'
import { anyProgramsSectionVisible } from '@/lib/section-visibility'

const CharityHeroBackground = () => {
  // The strapline is the supporting organization's own positioning; any other
  // site leads with its own description instead.
  const strapline = isSupportingOrgSite()
    ? 'Connecting Students, Professionals, & Businesses with Charities in Need'
    : cardDescription()
  return (
    <div id="hero" className="relative w-full pb-[100px] overflow-hidden">
      {/* 1. Base Blue Layer */}
      <div className="absolute inset-0 bg-[#2E6F8E]" />
      {/* 2. ULTRA-THIN White Diagonal Strip - HALF HEIGHT */}
      <div
        className="absolute inset-0 bg-white"
        style={{
          clipPath: 'polygon(0% 108%, 100% 32%, 100% 35%, 0% 111%)',
        }}
      />

      {/* 3. Orange Bottom-Right Section - Starts exactly where white ends */}
      <div
        className="absolute inset-0 bg-[#E4731E]"
        style={{
          clipPath: 'polygon(0% 111%, 100% 35%, 100% 100%, 0% 100%)',
        }}
      />

      <div className="hero-container flex flex-col lg:flex-row gap-[40px] lg:gap-[0px] items-center justify-between relative z-10 text-white pt-[130px] w-[90%] mx-auto max-w-[1280px] lg:px-[20px]">
        <div className="w-full lg:w-[565px]">
          <h1 className="text-[3.125rem] lg:text-[3.75rem] font-[500] text-[#FFFFFF] leading-[120%] mb-[20px] faustina-font">
            Welcome to <br /> {siteConfig.name}
          </h1>
          <p className="text-[1.5rem] font-[400] leading-[120%] text-[#FFFFFF] mb-[20px] lato-font">
            {strapline}
          </p>
          <a
            href="#volunteer"
            className="top-[378px] w-[300px] lg:w-[351px] h-[54px] opacity-100 rounded-[27px] px-[32px] py-[18px] flex items-center justify-center gap-[10px] bg-[#FFFFFF] text-[#113563] text-[1.25rem] font-[400] leading-[100%] mb-[10px] whitespace-nowrap lato-font"
          >
            Volunteer
          </a>
          <div className="flex gap-[5px]">
            <a
              href="#donate"
              className="top-[442px] w-[130px] lg:w-[173px] h-[54px] opacity-100 rounded-[27px] px-[32px] py-[18px] flex items-center justify-center gap-[10px] bg-[#FFFFFF] text-[#113563] text-[1.25rem] font-[400] leading-[100%] whitespace-nowrap lato-font"
            >
              Donate
            </a>
            {anyProgramsSectionVisible() && (
              <a
                href="#programs"
                className="top-[442px] w-[173px] h-[54px] opacity-100 rounded-[27px] px-[32px] py-[18px] flex items-center justify-center gap-[10px] bg-[#FFFFFF] text-[#113563] text-[1.25rem] font-[400] leading-[100%] whitespace-nowrap lato-font"
              >
                Our Programs
              </a>
            )}
          </div>
        </div>

        {/* Fixed right side image section. The frame is a circle, so the picture
            inside it is always clipped to one: a square image can never show
            its corners here, whatever file is put in its place. */}
        <div className="relative w-full max-w-[445px] aspect-square bg-white rounded-full p-12 flex items-center justify-center">
          <div className="relative w-full h-full rounded-full overflow-hidden">
            <Image
              src={assetPath('/Images/figma-hero-img.webp')}
              alt="Hero image"
              fill
              className="object-cover"
              priority
              sizes="(max-width: 1024px) 100vw, 445px"
            />
          </div>
        </div>
      </div>
    </div>
  )
}

export default CharityHeroBackground
