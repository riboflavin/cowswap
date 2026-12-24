'use client'

import { ReactNode, useCallback, useEffect, useMemo, useRef } from 'react'

import { useCowAnalytics } from '@cowprotocol/analytics'
import { Font } from '@cowprotocol/ui'

import Image from 'next/image'
import { CowFiCategory } from 'src/common/analytics/types'
import styled from 'styled-components/macro'

import { DEFAULT_HOUSE_AD_HREF, type HouseAd as HouseAdData, type HouseAdFormat } from '@/data/house-ads'

// Colors sampled from the designer's exported PNGs.
const SKY = '#65d9ff'
const NAVY = '#012f7a'

const VIEW_VISIBLE_RATIO = 0.5
const VIEW_VISIBLE_MS = 1000

export interface HouseAdProps {
  ad: HouseAdData
  format: HouseAdFormat
  articleSlug: string
  /** Where in the article the unit sits (0-based section index, or -1 for the sidebar). */
  position?: number
  /** Experiment variant label, reported with every event. */
  variant?: string
}

export function buildHouseAdHref(ad: HouseAdData, articleSlug: string): string {
  // Built here (not via addUtmToUrl) so the param names are the standard utm_source etc.
  const url = new URL(ad.href ?? DEFAULT_HOUSE_AD_HREF)
  url.searchParams.set('utm_source', 'blog')
  url.searchParams.set('utm_medium', 'house_ad')
  url.searchParams.set('utm_campaign', ad.id)
  if (articleSlug) url.searchParams.set('utm_content', articleSlug)
  return url.toString()
}

export function HouseAd({ ad, format, articleSlug, position = 0, variant = 'default' }: HouseAdProps): ReactNode {
  const analytics = useCowAnalytics()
  const ref = useRef<HTMLElement>(null)
  const href = useMemo(() => buildHouseAdHref(ad, articleSlug), [ad, articleSlug])

  const sendAdEvent = useCallback(
    (action: 'house_ad_view' | 'house_ad_click') => {
      analytics.sendEvent({
        category: CowFiCategory.KNOWLEDGEBASE,
        action,
        label: ad.id,
        ad_id: ad.id,
        ad_format: format,
        ad_position: position,
        article_slug: articleSlug,
        variant,
      })
    },
    [analytics, ad.id, format, position, articleSlug, variant],
  )

  // One `house_ad_view` per page load, once at least half of the unit has been on screen for a second.
  useEffect(() => {
    const node = ref.current
    if (!node || typeof IntersectionObserver === 'undefined') return

    let timer: ReturnType<typeof setTimeout> | undefined
    let sent = false
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (sent) return
        if (entry.isIntersecting && entry.intersectionRatio >= VIEW_VISIBLE_RATIO) {
          timer =
            timer ??
            setTimeout(() => {
              sent = true
              sendAdEvent('house_ad_view')
              observer.disconnect()
            }, VIEW_VISIBLE_MS)
        } else if (timer) {
          clearTimeout(timer)
          timer = undefined
        }
      },
      { threshold: [0, VIEW_VISIBLE_RATIO, 1] },
    )
    observer.observe(node)

    return () => {
      if (timer) clearTimeout(timer)
      observer.disconnect()
    }
  }, [sendAdEvent])

  const onClick = (): void => sendAdEvent('house_ad_click')
  const common = { 'data-house-ad': ad.id, 'data-house-ad-format': format }

  if (format === 'compact') {
    return (
      <CompactCard ref={ref} aria-label="Promotion" {...common}>
        <Headline $size={20}>{ad.headline}</Headline>
        <Body>
          {withTrailingPeriod(ad.body)}{' '}
          <TextLink href={href} target="_blank" rel="noopener" onClick={onClick}>
            {ad.cta} →
          </TextLink>
        </Body>
      </CompactCard>
    )
  }

  if (format === 'sidebar') {
    const { src, width, height, position: artPosition } = ad.art.sidebar
    const art = (
      <SidebarArt $position={artPosition}>
        <Image src={src} alt={ad.artAlt} width={width} height={height} unoptimized />
      </SidebarArt>
    )

    return (
      <SidebarCard ref={ref} aria-label="Promotion" {...common}>
        {artPosition === 'top' && art}
        <SidebarText $artPosition={artPosition}>
          <Headline $size={22}>{ad.headline}</Headline>
          <Body $small>{ad.body}</Body>
          <PillLink href={href} target="_blank" rel="noopener" onClick={onClick} $pinned={artPosition === 'top'}>
            {ad.cta} →
          </PillLink>
        </SidebarText>
        {artPosition === 'bottom' && art}
      </SidebarCard>
    )
  }

  // `inline` and `end` share the horizontal layout.
  return (
    <InlineCard ref={ref} aria-label="Promotion" {...common}>
      <InlineArt>
        <Image src={ad.art.primary} alt={ad.artAlt} width={180} height={200} unoptimized />
      </InlineArt>
      <InlineText>
        <Headline $size={25}>{ad.headline}</Headline>
        <Body>{ad.body}</Body>
        <PillLink href={href} target="_blank" rel="noopener" onClick={onClick}>
          {ad.cta} →
        </PillLink>
      </InlineText>
    </InlineCard>
  )
}

function withTrailingPeriod(text: string): string {
  return /[.!?]$/.test(text) ? text : `${text}.`
}

const Card = styled.aside`
  position: relative;
  overflow: hidden;
  box-sizing: border-box;
  background: ${SKY};
  color: ${NAVY};
  font-family: ${Font.familyStudioFeixen};
  border-radius: 20px;
  /* The article body styles every <img>; keep the illustrations untouched. */
  img {
    margin: 0;
    border-radius: 0;
    max-width: none;
  }
`

const Headline = styled.p<{ $size: number }>`
  margin: 0;
  font-size: ${({ $size }) => $size}px;
  font-weight: 700;
  line-height: 1.2;
  letter-spacing: -0.01em;
  color: ${NAVY};
`

const Body = styled.p<{ $small?: boolean }>`
  margin: 0;
  font-size: ${({ $small }) => ($small ? '13px' : '14px')};
  font-weight: 500;
  line-height: 1.4;
  color: ${NAVY};
`

const pillStyles = `
  display: inline-flex;
  align-items: center;
  align-self: flex-start;
  height: 34px;
  padding: 0 14px;
  border-radius: 17px;
  background: ${NAVY};
  color: ${SKY};
  font-size: 14px;
  font-weight: 700;
  line-height: 1;
  text-decoration: none;
  white-space: nowrap;
  transition: transform 0.15s ease, background 0.15s ease;

  &:hover {
    transform: translateY(-1px);
    background: #0a4aa8;
  }
`

const PillLink = styled.a<{ $pinned?: boolean }>`
  ${pillStyles}
  ${({ $pinned }) => ($pinned ? 'margin-top: auto;' : '')}
`

const TextLink = styled.a`
  color: ${NAVY};
  font-weight: 700;
  text-decoration: underline;
  text-underline-offset: 2px;
  white-space: nowrap;
`

/* ---------- inline / end (725 x 200) ---------- */

const InlineCard = styled(Card)`
  display: flex;
  align-items: stretch;
  width: 100%;
  min-height: 200px;
  margin: 3.2rem 0;

  @media (max-width: 600px) {
    flex-direction: column;
  }
`

const InlineArt = styled.div`
  flex: 0 0 188px;
  position: relative;
  min-height: 200px;

  img {
    position: absolute;
    top: 0;
    left: 0;
    width: 180px;
    height: 100%;
    object-fit: cover;
    object-position: left center;
  }

  @media (max-width: 600px) {
    flex: 0 0 auto;
    min-height: 0;
    height: 110px;

    img {
      width: 100%;
      object-fit: cover;
      object-position: left center;
    }
  }
`

const InlineText = styled.div`
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 12px;
  padding: 20px 28px 20px 0;
  flex: 1;

  @media (max-width: 600px) {
    padding: 16px 20px 22px;
  }
`

/* ---------- compact (725 x 100) ---------- */

const CompactCard = styled(Card)`
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 6px;
  width: 100%;
  min-height: 100px;
  padding: 16px 22px;
  margin: 2.4rem 0;
`

/* ---------- sidebar (280 x 400) ---------- */

const SidebarCard = styled(Card)`
  display: flex;
  flex-direction: column;
  width: 100%;
  max-width: 280px;
  min-height: 400px;
  margin: 2.4rem auto 0;
`

const SidebarArt = styled.div<{ $position: 'top' | 'bottom' }>`
  flex: 0 0 auto;
  line-height: 0;
  ${({ $position }) => ($position === 'bottom' ? 'margin-top: auto;' : '')}

  img {
    width: 100%;
    height: auto;
  }
`

const SidebarText = styled.div<{ $artPosition: 'top' | 'bottom' }>`
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: ${({ $artPosition }) => ($artPosition === 'top' ? '14px 20px 24px' : '28px 20px 20px')};
  ${({ $artPosition }) => ($artPosition === 'top' ? 'flex: 1;' : '')}
`
