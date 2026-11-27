import { describe, expect, it } from 'vitest'
import { type Block, type Inline, parseInline, parseMarkdown } from './parse-markdown'

const text = (value: string): Inline => ({ type: 'text', text: value })

describe('inline markdown', () => {
  it('nests emphasis inside strong and the other way round', () => {
    expect(parseInline('**a *b* c**')).toEqual([
      {
        type: 'strong',
        children: [text('a '), { type: 'em', children: [text('b')] }, text(' c')],
      },
    ])
    expect(parseInline('*a **b** c*')).toEqual([
      {
        type: 'em',
        children: [text('a '), { type: 'strong', children: [text('b')] }, text(' c')],
      },
    ])
    expect(parseInline('***both***')).toEqual([
      { type: 'em', children: [{ type: 'strong', children: [text('both')] }] },
    ])
  })

  it('leaves an unclosed marker as the characters the person wrote', () => {
    expect(parseInline('**open')).toEqual([text('**open')])
    expect(parseInline('a `open')).toEqual([text('a `open')])
    expect(parseInline('**foo*')).toEqual([text('*'), { type: 'em', children: [text('foo')] }])
    expect(parseInline('2 * 3 * 4')).toEqual([text('2 * 3 * 4')])
  })

  it('never reads an underscore as emphasis', () => {
    expect(parseInline('web_1 and web_2')).toEqual([text('web_1 and web_2')])
    expect(parseInline('_foo_ __bar__')).toEqual([text('_foo_ __bar__')])
  })

  it('shows a link and an image as their text, never their address', () => {
    expect(parseInline('see [the docs](https://evil.example/x) now')).toEqual([
      text('see the docs now'),
    ])
    expect(parseInline('![a chart](https://evil.example/p.png)')).toEqual([text('a chart')])
    expect(parseInline('[**bold** link](javascript:alert(1))')).toEqual([
      { type: 'strong', children: [text('bold')] },
      text(' link'),
    ])
    expect(parseInline('[link removed] and [x](y')).toEqual([text('[link removed] and [x](y')])
  })

  it('keeps raw HTML as characters', () => {
    expect(parseInline('<script>alert(1)</script> <b>x</b>')).toEqual([
      text('<script>alert(1)</script> <b>x</b>'),
    ])
  })

  it('keeps inline code verbatim, markers included', () => {
    expect(parseInline('run `**rm** [a](b)` now')).toEqual([
      text('run '),
      { type: 'code', text: '**rm** [a](b)' },
      text(' now'),
    ])
  })

  it('strips one padding space pair from inline code, and only a pair', () => {
    expect(parseInline('`  two  `')).toEqual([{ type: 'code', text: ' two ' }])
    expect(parseInline('` one`')).toEqual([{ type: 'code', text: ' one' }])
  })

  it('honours a backslash escape', () => {
    expect(parseInline('\\*not em\\*')).toEqual([text('*not em*')])
  })
})

describe('block markdown', () => {
  it('keeps a fenced code block verbatim, blank lines and markers included', () => {
    const source = ['before', '```bash', '**x**', '', '  - not a list', '<b>', '```', 'after'].join(
      '\n',
    )
    expect(parseMarkdown(source)).toEqual([
      { type: 'paragraph', children: [text('before')] },
      { type: 'code', text: '**x**\n\n  - not a list\n<b>' },
      { type: 'paragraph', children: [text('after')] },
    ])
  })

  it('takes an unclosed fence to the end of the text', () => {
    expect(parseMarkdown('```\nls -la\nwhoami')).toEqual([{ type: 'code', text: 'ls -la\nwhoami' }])
  })

  it('does not close a fence on a shorter or different one', () => {
    expect(parseMarkdown('````\n```\nx\n````')).toEqual([{ type: 'code', text: '```\nx' }])
  })

  it('reads bullet and numbered lists, one list per kind', () => {
    expect(parseMarkdown('- a\n* b\n1. c\n2) d')).toEqual([
      {
        type: 'list',
        ordered: false,
        items: [
          { inlines: [text('a')], nested: [] },
          { inlines: [text('b')], nested: [] },
        ],
      },
      {
        type: 'list',
        ordered: true,
        items: [
          { inlines: [text('c')], nested: [] },
          { inlines: [text('d')], nested: [] },
        ],
      },
    ])
  })

  it('nests a deeper-indented list under the item above it', () => {
    expect(parseMarkdown('- a\n  1. x\n  2. y\n- b')).toEqual([
      {
        type: 'list',
        ordered: false,
        items: [
          {
            inlines: [text('a')],
            nested: [
              {
                type: 'list',
                ordered: true,
                items: [
                  { inlines: [text('x')], nested: [] },
                  { inlines: [text('y')], nested: [] },
                ],
              },
            ],
          },
          { inlines: [text('b')], nested: [] },
        ],
      },
    ])
  })

  it('does not take bold text at the start of a line for a bullet', () => {
    expect(parseMarkdown('**web-1** is up')).toEqual([
      {
        type: 'paragraph',
        children: [{ type: 'strong', children: [text('web-1')] }, text(' is up')],
      },
    ])
  })

  it('turns a heading into a bold line and a single newline into a break', () => {
    expect(parseMarkdown('## Status\nline one\nline two')).toEqual([
      { type: 'paragraph', children: [{ type: 'strong', children: [text('Status')] }] },
      { type: 'paragraph', children: [text('line one'), { type: 'br' }, text('line two')] },
    ])
  })

  it('separates paragraphs at a blank line', () => {
    expect(parseMarkdown('a\n\n\nb')).toHaveLength(2)
  })
})

describe('hostile input', () => {
  it('finishes fast on a long run of asterisks and on unmatched openers', () => {
    const inputs = [
      '*'.repeat(50000),
      '**'.repeat(20000),
      '*a '.repeat(10000),
      'a* '.repeat(40000),
      '*a**b'.repeat(8000),
      '[['.repeat(50000) + 'x',
      '[a]('.repeat(25000),
      '``a`'.repeat(25000),
      '`'.repeat(20001),
    ]
    const started = performance.now()
    for (const input of inputs) parseMarkdown(input)
    expect(performance.now() - started).toBeLessThan(2000)
  })

  it('keeps the tree shallow however deep the input nests', () => {
    const depthOf = (inlines: Inline[]): number =>
      Math.max(
        0,
        ...inlines.map((inline) =>
          inline.type === 'strong' || inline.type === 'em' ? 1 + depthOf(inline.children) : 0,
        ),
      )
    const open = '*a '.repeat(500)
    const close = ' a*'.repeat(500)
    const blocks = parseMarkdown(open + close)
    const paragraph = blocks[0]
    expect(paragraph?.type).toBe('paragraph')
    if (paragraph?.type === 'paragraph') expect(depthOf(paragraph.children)).toBeLessThanOrEqual(8)

    const listDepth = (block: Block): number =>
      block.type === 'list'
        ? 1 + Math.max(0, ...block.items.flatMap((item) => item.nested.map(listDepth)))
        : 0
    const lines = Array.from({ length: 300 }, (_, level) => `${' '.repeat(level * 2)}- x`)
    const parsed = parseMarkdown(lines.join('\n'))
    expect(Math.max(...parsed.map(listDepth))).toBeLessThanOrEqual(10)
  })
})
