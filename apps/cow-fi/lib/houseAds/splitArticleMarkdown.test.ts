import { countWords, splitArticleMarkdown } from './splitArticleMarkdown'

const para = (n: number): string =>
  `Paragraph ${n} has enough words in it to look like a real sentence of article prose.`

describe('splitArticleMarkdown', () => {
  it('cuts right before the second ## heading', () => {
    const md = [para(1), '## One', para(2), para(3), '## Two', para(4), para(5), '## Three', para(6), para(7)].join(
      '\n\n',
    )
    const result = splitArticleMarkdown(md)

    expect(result?.strategy).toBe('heading')
    expect(result?.head).toContain('## One')
    expect(result?.head).not.toContain('## Two')
    expect(result?.tail.startsWith('## Two')).toBe(true)
  })

  it('does not lose or reorder content', () => {
    const md = [para(1), '## One', para(2), '## Two', para(3), '## Three', para(4)].join('\n\n')
    const result = splitArticleMarkdown(md)

    expect(`${result?.head}\n\n${result?.tail}`).toBe(md)
  })

  it('ignores ## lines inside code fences', () => {
    const md = [
      para(1),
      ['```', '## not a heading', '```'].join('\n'),
      para(2),
      '## Real',
      para(3),
      para(4),
      '## Real 2',
      para(5),
      para(6),
      para(7),
      para(8),
    ].join('\n\n')
    const result = splitArticleMarkdown(md)

    expect(result?.strategy).toBe('heading')
    expect(result?.tail.startsWith('## Real 2')).toBe(true)
    expect(result?.head).toContain('## not a heading')
  })

  it('falls back to a paragraph boundary when there are fewer than two ## headings', () => {
    const md = Array.from({ length: 12 }, (_, i) => para(i + 1)).join('\n\n')
    const result = splitArticleMarkdown(md)

    expect(result?.strategy).toBe('paragraph')
    expect(result?.head.split('\n\n')).toHaveLength(5)
    expect(result?.tail.startsWith(para(6))).toBe(true)
  })

  it('does not cut inside a list', () => {
    const list = ['- item one', '- item two', '- item three'].join('\n')
    const md = [para(1), para(2), para(3), para(4), list, para(5), para(6), para(7), para(8)].join('\n\n')
    const result = splitArticleMarkdown(md)

    // the fifth block is a list, so the paragraph fallback must not cut right after it
    expect(result === null || !result.head.endsWith('- item three')).toBe(true)
  })

  it('returns null when the article is too short to split', () => {
    expect(splitArticleMarkdown(para(1))).toBeNull()
    expect(splitArticleMarkdown('')).toBeNull()
  })

  it('does not cut when too little content would remain after the ad', () => {
    const md = [para(1), '## One', para(2), para(3), para(4), para(5), '## Two', 'x'].join('\n\n')

    expect(splitArticleMarkdown(md, { minTailFraction: 0.5 })).toBeNull()
  })
})

describe('countWords', () => {
  it('counts whitespace-separated words', () => {
    expect(countWords('  one two\nthree  ')).toBe(3)
    expect(countWords('')).toBe(0)
  })
})
