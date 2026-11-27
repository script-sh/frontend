import { describe, expect, it } from 'vitest'
import { renderWithProviders as render } from '@/shared/lib/test/render-with-providers'
import { Markdown } from './markdown'

describe('Markdown', () => {
  it('renders hostile input as characters: no script, no anchor, no image, no handler', () => {
    const { container } = render(
      <Markdown
        text={
          '<script>alert(1)</script> <img src=x onerror=alert(1)>\n\n[go](javascript:alert(1)) ![p](https://evil.example/p.png)'
        }
      />,
    )
    expect(container.querySelector('script, img, a')).toBeNull()
    expect(container.textContent).toContain('<script>alert(1)</script>')
    expect(container.textContent).toContain('go')
    expect(container.textContent).not.toContain('javascript:')
    expect(container.textContent).not.toContain('evil.example')
  })

  it('renders a code block as text, whatever markup it contains', () => {
    const { container } = render(<Markdown text={'```\n<b>x</b> <script>1</script>\n```'} />)
    expect(container.querySelector('b, script')).toBeNull()
    expect(container.querySelector('pre code')?.textContent).toBe('<b>x</b> <script>1</script>')
  })

  it('renders emphasis, code and lists as elements', () => {
    const { container } = render(<Markdown text={'**a** *b* `c`\n\n- x\n- y\n\n1. z'} />)
    expect(container.querySelector('strong')?.textContent).toBe('a')
    expect(container.querySelector('em')?.textContent).toBe('b')
    expect(container.querySelector('code')?.textContent).toBe('c')
    expect(container.querySelectorAll('ul > li')).toHaveLength(2)
    expect(container.querySelectorAll('ol > li')).toHaveLength(1)
  })

  it('renders a nested list inside the item that owns it', () => {
    const { container } = render(<Markdown text={'- a\n  - b\n    1. c'} />)
    expect(container.querySelectorAll('ul ul > li')).toHaveLength(1)
    expect(container.querySelector('ul ul ol > li')?.textContent).toBe('c')
  })
})
