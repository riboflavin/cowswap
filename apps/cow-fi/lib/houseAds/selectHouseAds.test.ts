import { hashString, selectHouseAds } from './selectHouseAds'

import { HOUSE_ADS, HOUSE_AD_RULES } from '@/data/house-ads'

const select = (slug: string, wordCount = 1500, holdoutPercent = 0): ReturnType<typeof selectHouseAds> =>
  selectHouseAds({ slug, wordCount, holdoutPercent })

describe('selectHouseAds', () => {
  it('is deterministic for a slug', () => {
    expect(select('what-is-a-defi-aggregator')).toEqual(select('what-is-a-defi-aggregator'))
    expect(hashString('abc')).toBe(hashString('abc'))
  })

  it.each([
    ['what-is-a-sandwich-attack-and-how-can-you-protect-yourself', 'mev-protection'],
    ['what-are-mev-bots-and-how-do-they-make-money', 'mev-protection'],
    ['what-are-the-current-best-practices-for-using-cross-chain-bridges', 'best-bridge'],
    ['what-is-a-defi-aggregator', 'dex-aggregator'],
    ['are-intents-based-aggregators-any-smoother-than-traditional-swaps', 'dex-aggregator'],
    ['how-to-use-limit-orders-on-cow-swap', 'limit-orders'],
    ['eip-1271-explained', 'smart-contract-wallets'],
  ])('maps %s to %s', (slug, adId) => {
    expect(select(slug).inline?.id).toBe(adId)
  })

  it('falls back to the generic pool when no rule matches', () => {
    const selection = select('cow-dao-july-2024-highlights')

    expect(selection.rule).toBe('fallback')
    expect(['dont-get-milked', 'retention', 'enough-reading']).toContain(selection.inline?.id)
  })

  it('never shows the same ad twice on one page', () => {
    const slugs = ['a', 'b', 'what-is-a-defi-aggregator', 'bridge-guide', 'mev-guide', 'eip-1271-explained', 'x-y-z']

    for (const slug of slugs) {
      const { inline, sidebar, end } = select(slug)
      const ids = [inline, sidebar, end].filter(Boolean).map((ad) => ad?.id)

      expect(new Set(ids).size).toBe(ids.length)
      expect(end).not.toBeNull()
    }
  })

  it('keeps only the end-of-article unit on short articles', () => {
    const { inline, sidebar, end } = select('what-is-a-defi-aggregator', 250)

    expect(inline).toBeNull()
    expect(sidebar).toBeNull()
    expect(end).not.toBeNull()
  })

  it('holds out roughly the configured share of articles', () => {
    const total = 2000
    let holdout = 0
    for (let i = 0; i < total; i++) {
      if (selectHouseAds({ slug: `article-number-${i}`, wordCount: 1500, holdoutPercent: 10 }).group === 'holdout')
        holdout++
    }

    expect(holdout / total).toBeGreaterThan(0.07)
    expect(holdout / total).toBeLessThan(0.13)
  })

  it('shows no ads to holdout or excluded articles', () => {
    let holdoutSlug = ''
    for (let i = 0; i < 500 && !holdoutSlug; i++) {
      const slug = `slug-${i}`
      if (selectHouseAds({ slug, wordCount: 1500, holdoutPercent: 10 }).group === 'holdout') holdoutSlug = slug
    }
    const held = selectHouseAds({ slug: holdoutSlug, wordCount: 1500, holdoutPercent: 10 })

    expect(held.inline).toBeNull()
    expect(held.sidebar).toBeNull()
    expect(held.end).toBeNull()
    expect(selectHouseAds({ slug: '', wordCount: 1500 }).group).toBe('excluded')
  })
})

describe('house ad registry', () => {
  it('has unique ids and every rule points at a real ad', () => {
    const ids = HOUSE_ADS.map((ad) => ad.id)

    expect(new Set(ids).size).toBe(ids.length)
    HOUSE_AD_RULES.forEach((rule) => rule.ads.forEach((id) => expect(ids).toContain(id)))
  })
})
