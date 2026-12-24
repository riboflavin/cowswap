import { COW_SWAP_CTA } from '@/const/cta'

/**
 * House ads: branded promotional units rendered inside /learn articles.
 *
 * Everything an editor would want to change lives in this file (copy, art, targeting).
 * The field names intentionally mirror a future CMS `house-ad` content type.
 */

export interface HouseAd {
  /** Stable id, used as `utm_campaign` and as the `ad_id` analytics parameter. */
  id: string
  headline: string
  body: string
  cta: string
  /** Destination. Defaults to the CoW Swap app. */
  href?: string
  art: HouseAdArt
  /** Alt text for the illustration (decorative art is described briefly). */
  artAlt: string
}

export interface HouseAdArt {
  /** Illustration for the horizontal layout (inline / end). 180x200, bleeds off the left edge. */
  primary: string
  /** Illustration for the vertical layout (sidebar). 280px wide, pinned to the top or bottom of the card. */
  sidebar: { src: string; width: number; height: number; position: 'top' | 'bottom' }
}

export type HouseAdFormat = 'inline' | 'compact' | 'sidebar' | 'end'

const ART_DIR = '/images/house-ads'

const art = (n: number, sidebarHeight: number, position: 'top' | 'bottom'): HouseAdArt => ({
  primary: `${ART_DIR}/primary-${n}.png`,
  sidebar: { src: `${ART_DIR}/sidebar-${n}.png`, width: 280, height: sidebarHeight, position },
})

export const HOUSE_ADS: readonly HouseAd[] = [
  {
    id: 'mev-protection',
    headline: 'You just learned how MEV works. Now stop paying for it.',
    body: 'CoW Swap routes your trades through batch auctions that protect you from front-runners, sandwich attacks, and other MEV – automatically',
    cta: 'Trade without the tax',
    art: art(1, 128, 'top'),
    artAlt: 'A shield',
  },
  {
    id: 'dont-get-milked',
    headline: 'Don’t get milked.',
    body: 'Every DEX you’ve ever used has been extracting value from your trades. CoW Swap finds you surplus instead — $441M+ returned to users so far.',
    cta: 'Swap smarter on CoW Swap',
    art: art(2, 202, 'top'),
    artAlt: 'A coin dripping milk',
  },
  {
    id: 'best-bridge',
    headline: 'You found the best bridge. Now find the best swap.',
    body: 'CoW Swap gives you MEV protection, gasless trading, and surplus on every order. No extra steps. No extra fees.',
    cta: 'Try CoW Swap',
    art: art(3, 158, 'top'),
    artAlt: 'A chain of network logos',
  },
  {
    id: 'dex-aggregator',
    headline: 'This is what a DEX aggregator should look like.',
    body: 'CoW Swap searches every liquidity source, batches your order with others to find Coincidences of Wants, and always tries to get you more than you asked for.',
    cta: 'See it in action',
    art: art(4, 138, 'bottom'),
    artAlt: 'A cow standing on a stack of coins',
  },
  {
    id: 'intents',
    headline: 'Intents-based trading sounds complex. Using it isn’t.',
    body: 'Tell CoW Swap what you want. Our solvers compete to give you the best possible outcome — no slippage settings, no MEV anxiety, no gas juggling.',
    cta: 'Place your first intent',
    art: art(5, 111, 'top'),
    artAlt: 'A cow relaxing under a beach umbrella',
  },
  {
    id: 'retention',
    headline: '42% of CoW Swap users come back every month. Here’s why.',
    body: '#1 retention rate in DeFi. $83B+ traded. $441M+ in surplus found. CoW Swap just keeps getting you better deals.',
    cta: 'Join the herd',
    art: art(6, 110, 'top'),
    artAlt: 'A medal with a cow on it',
  },
  {
    id: 'failed-transactions',
    headline: 'Failed transaction? Not your fault. Still your problem — unless you use CoW Swap.',
    body: 'CoW Swap never charges you for failed transactions. Gas is paid in your sell token. Trading the way it should be.',
    cta: 'Trade without the worry',
    art: art(7, 93, 'top'),
    artAlt: 'An outline of a gas can',
  },
  {
    id: 'limit-orders',
    headline: 'Your limit order deserves a surplus too.',
    body: 'CoW Swap is one of the only DEXs that offers limit orders — and the only one that still finds you surplus on them.',
    cta: 'Set your limit, beat your price',
    art: art(8, 156, 'bottom'),
    artAlt: 'A stack of coins',
  },
  {
    id: 'enough-reading',
    headline: 'You’ve read enough about DeFi. Time to actually DeFi.',
    body: 'CoW Swap is the DEX built for people who’ve done their homework. MEV protection, batch auctions, surplus on every trade. No catch.',
    cta: 'Start trading on CoW Swap',
    art: art(9, 108, 'top'),
    artAlt: 'A row of DeFi icons',
  },
  {
    id: 'smart-contract-wallets',
    headline: 'Smart contract wallets trust CoW Swap. So do 50% of them.',
    body: 'CoW Swap holds 50% market share among smart contract wallets. Built for the way power users actually trade.',
    cta: 'Trade like a pro',
    art: art(10, 155, 'top'),
    artAlt: 'A pie chart',
  },
]

export const HOUSE_ADS_BY_ID: Readonly<Record<string, HouseAd>> = Object.fromEntries(HOUSE_ADS.map((ad) => [ad.id, ad]))

export const DEFAULT_HOUSE_AD_HREF = COW_SWAP_CTA.href

/**
 * Targeting rules, evaluated in order against the article slug. First match wins.
 * `ads` is a pool: when it has more than one id, one is picked deterministically from the slug.
 */
export interface HouseAdRule {
  /** Free-form note for humans. */
  name: string
  /** Matched against the article slug (e.g. `what-is-a-defi-aggregator`). */
  pattern: RegExp
  ads: readonly string[]
}

export const HOUSE_AD_RULES: readonly HouseAdRule[] = [
  { name: 'MEV', pattern: /(^|-)(mev|sandwich|front-?run\w*|backrun\w*)(-|$)/, ads: ['mev-protection'] },
  { name: 'Bridges', pattern: /bridg|cross-chain|crosschain/, ads: ['best-bridge'] },
  { name: 'Aggregators', pattern: /aggregat|(^|-)dex(es)?(-|$)|decentrali[sz]ed-exchange/, ads: ['dex-aggregator'] },
  { name: 'Intents', pattern: /(^|-)intents?(-|$)/, ads: ['intents'] },
  {
    name: 'Order types',
    pattern: /limit|(^|-)twap(-|$)|stop-loss|take-profit|order-types?/,
    ads: ['limit-orders'],
  },
  {
    name: 'Smart contract wallets',
    pattern: /smart-contract-wallet|(^|-)safe(-|$)|eip-?1271|account-abstraction|multisig/,
    ads: ['smart-contract-wallets'],
  },
  { name: 'Gas and failures', pattern: /(^|-)(gas|failed|slippage|revert\w*)(-|$)/, ads: ['failed-transactions'] },
]

/** Ads used when no rule matches. */
export const FALLBACK_AD_IDS: readonly string[] = ['dont-get-milked', 'retention', 'enough-reading']

/** Preferred ad for the end-of-article slot (written for readers who finished a long read). */
export const END_OF_ARTICLE_AD_IDS: readonly string[] = ['enough-reading', 'retention', 'dont-get-milked']

/** Preferred ads for the sidebar slot, used when different from the inline ad. */
export const SIDEBAR_AD_IDS: readonly string[] = ['retention', 'dont-get-milked', 'enough-reading']

/** Which placements are switched on. */
export const HOUSE_AD_PLACEMENTS = {
  inline: true,
  sidebar: true,
  end: true,
} as const

/** Percentage of articles that deliberately show no house ads, so we can measure lift. 0–100. */
export const HOUSE_AD_HOLDOUT_PERCENT = 10

/** Articles shorter than this (in words) get no inline or sidebar ad. */
export const HOUSE_AD_MIN_WORDS = 400

/** Slugs that never show house ads. */
export const HOUSE_AD_EXCLUDED_SLUGS: ReadonlySet<string> = new Set<string>([])
