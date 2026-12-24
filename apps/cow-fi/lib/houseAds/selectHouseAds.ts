import {
  END_OF_ARTICLE_AD_IDS,
  FALLBACK_AD_IDS,
  HOUSE_ADS_BY_ID,
  HOUSE_AD_EXCLUDED_SLUGS,
  HOUSE_AD_HOLDOUT_PERCENT,
  HOUSE_AD_MIN_WORDS,
  HOUSE_AD_PLACEMENTS,
  HOUSE_AD_RULES,
  SIDEBAR_AD_IDS,
  type HouseAd,
  type HouseAdRule,
} from '@/data/house-ads'

export type HouseAdGroup = 'treatment' | 'holdout' | 'excluded'

export interface HouseAdSelection {
  group: HouseAdGroup
  /** Contextual ad shown inside the article body. */
  inline: HouseAd | null
  /** Ad shown in the sticky sidebar. Always a different ad from `inline`. */
  sidebar: HouseAd | null
  /** Ad shown after the last paragraph. Different from `inline` and `sidebar`. */
  end: HouseAd | null
  /** Name of the rule that picked the inline ad, or `fallback`. For debugging and reporting. */
  rule: string
}

export interface SelectHouseAdsOptions {
  slug: string
  wordCount: number
  rules?: readonly HouseAdRule[]
  holdoutPercent?: number
  minWords?: number
}

const EMPTY: Omit<HouseAdSelection, 'group'> = { inline: null, sidebar: null, end: null, rule: 'none' }

/** 32-bit FNV-1a. Stable across server and client, so the HTML a page is cached with never mismatches. */
export function hashString(value: string): number {
  let hash = 0x811c9dc5
  for (let i = 0; i < value.length; i++) {
    hash ^= value.charCodeAt(i)
    hash = Math.imul(hash, 0x01000193)
  }
  return hash >>> 0
}

export function selectHouseAds({
  slug,
  wordCount,
  rules = HOUSE_AD_RULES,
  holdoutPercent = HOUSE_AD_HOLDOUT_PERCENT,
  minWords = HOUSE_AD_MIN_WORDS,
}: SelectHouseAdsOptions): HouseAdSelection {
  if (!slug || HOUSE_AD_EXCLUDED_SLUGS.has(slug)) return { group: 'excluded', ...EMPTY }

  if (holdoutPercent > 0 && hashString(`holdout:${slug}`) % 100 < holdoutPercent) {
    return { group: 'holdout', ...EMPTY }
  }

  const matched = rules.find((rule) => rule.pattern.test(slug))
  const inlineId = pick(matched ? matched.ads : FALLBACK_AD_IDS, slug, 'inline')
  const inline = resolve(inlineId)
  const taken = new Set<string>(inline ? [inline.id] : [])

  // Short articles keep only the end-of-article unit.
  const isShort = wordCount < minWords

  const sidebar = !isShort && HOUSE_AD_PLACEMENTS.sidebar ? firstFree(SIDEBAR_AD_IDS, taken, slug, 'sidebar') : null
  if (sidebar) taken.add(sidebar.id)

  const end = HOUSE_AD_PLACEMENTS.end ? firstFree(END_OF_ARTICLE_AD_IDS, taken, slug, 'end') : null

  return {
    group: 'treatment',
    inline: !isShort && HOUSE_AD_PLACEMENTS.inline ? inline : null,
    sidebar,
    end,
    rule: matched ? matched.name : 'fallback',
  }
}

/** First candidate from `preferred` (starting at a slug-based offset) that is not in `taken`. */
function firstFree(
  preferred: readonly string[],
  taken: ReadonlySet<string>,
  slug: string,
  salt: string,
): HouseAd | null {
  if (preferred.length === 0) return null
  const start = hashString(`${salt}:${slug}`) % preferred.length
  for (let i = 0; i < preferred.length; i++) {
    const id = preferred[(start + i) % preferred.length]
    if (!taken.has(id)) return resolve(id)
  }
  return null
}

function pick(pool: readonly string[], slug: string, salt: string): string | undefined {
  if (pool.length === 0) return undefined
  return pool[hashString(`${salt}:${slug}`) % pool.length]
}

function resolve(id: string | undefined): HouseAd | null {
  return (id && HOUSE_ADS_BY_ID[id]) || null
}
