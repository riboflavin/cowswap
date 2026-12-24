/**
 * Splits an article's markdown into two parts so an ad can be rendered between them.
 *
 * The CMS stores most articles as a single markdown block, and `skipHtml` strips raw HTML from it,
 * so ads cannot live in the markdown itself. We cut the text at a safe boundary and render the ad
 * in React between the two halves. Both halves are still valid markdown.
 *
 * Preferred cut: right before the Nth `##` heading (never splits a list, table or code block).
 * Fallback for articles without enough `##` headings: after a plain paragraph.
 */

export interface SplitMarkdownOptions {
  /** Cut before this `##` heading (1 = before the first). Default 2. */
  beforeHeadingNumber?: number
  /** Fallback: cut after this many plain paragraphs. Default 5. */
  afterParagraphNumber?: number
  /** Do not cut if less than this fraction of the article would remain after the ad. Default 0.2. */
  minTailFraction?: number
}

export interface SplitMarkdownResult {
  head: string
  tail: string
  /** How the cut was made. Useful for reporting and tests. */
  strategy: 'heading' | 'paragraph'
}

const FENCE = /^\s*(```|~~~)/
const H2 = /^##\s+\S/
const LIST_OR_BLOCK = /^\s*([-*+]\s|\d+[.)]\s|>|\||#{1,6}\s|```|~~~|!\[|<)/

export function countWords(text: string): number {
  const trimmed = text.trim()
  return trimmed ? trimmed.split(/\s+/).length : 0
}

export function splitArticleMarkdown(
  markdown: string,
  { beforeHeadingNumber = 2, afterParagraphNumber = 5, minTailFraction = 0.2 }: SplitMarkdownOptions = {},
): SplitMarkdownResult | null {
  if (!markdown.trim()) return null

  const lines = markdown.split('\n')
  const tailIsLongEnough = (cutLine: number): boolean => {
    const tailChars = lines.slice(cutLine).join('\n').length
    return tailChars >= markdown.length * minTailFraction
  }
  const build = (cutLine: number, strategy: SplitMarkdownResult['strategy']): SplitMarkdownResult => ({
    head: lines.slice(0, cutLine).join('\n').trimEnd(),
    tail: lines.slice(cutLine).join('\n').trimStart(),
    strategy,
  })

  const h2Lines = findH2Lines(lines)
  const headingCut = h2Lines[beforeHeadingNumber - 1]
  // The cut line must leave real content above it (not just a lone heading) and enough below it.
  if (
    headingCut !== undefined &&
    lines.slice(0, headingCut).join('').trim().length > 0 &&
    tailIsLongEnough(headingCut)
  ) {
    return build(headingCut, 'heading')
  }

  const paragraphs = findParagraphs(lines)
  const candidate = paragraphs[afterParagraphNumber - 1]
  const next = paragraphs[afterParagraphNumber]
  if (candidate && next && candidate.plain && !/^\s/.test(lines[next.start]) && tailIsLongEnough(next.start)) {
    return build(next.start, 'paragraph')
  }

  return null
}

/** Line index of every `##` heading that is outside a code fence. */
function findH2Lines(lines: string[]): number[] {
  const out: number[] = []
  let inFence = false
  lines.forEach((line, i) => {
    if (FENCE.test(line)) inFence = !inFence
    else if (!inFence && H2.test(line)) out.push(i)
  })
  return out
}

/** Index of the first line of each paragraph, together with whether that paragraph is plain prose. */
function findParagraphs(lines: string[]): { start: number; end: number; plain: boolean }[] {
  const paragraphs: { start: number; end: number; plain: boolean }[] = []
  let inFence = false
  let start = -1

  const close = (end: number): void => {
    if (start === -1) return
    const first = lines[start]
    paragraphs.push({ start, end, plain: !LIST_OR_BLOCK.test(first) && !/^\s{2,}\S/.test(first) })
    start = -1
  }

  lines.forEach((line, i) => {
    if (FENCE.test(line)) {
      if (start === -1) start = i
      inFence = !inFence
      return
    }
    if (inFence) return
    if (line.trim() === '') close(i - 1)
    else if (start === -1) start = i
  })
  close(lines.length - 1)

  return paragraphs
}
