import { describe, expect, it } from 'vitest'
import { insertAtCaret } from './insert-at-caret'

describe('insertAtCaret', () => {
  it('fills an empty box without stray spaces', () => {
    expect(insertAtCaret('', 0, 0, 'hello', 4000)).toEqual({
      text: 'hello',
      caret: 5,
      truncated: false,
    })
  })

  it('separates the text from its neighbours by exactly one space, and not when one is there', () => {
    expect(insertAtCaret('ab', 1, 1, 'x', 4000).text).toBe('a x b')
    expect(insertAtCaret('a b', 2, 2, 'x', 4000).text).toBe('a x b')
    expect(insertAtCaret('a\nb', 2, 2, 'x', 4000).text).toBe('a\nx b')
    expect(insertAtCaret('ab ', 2, 2, 'x', 4000)).toEqual({
      text: 'ab x ',
      caret: 4,
      truncated: false,
    })
  })

  it('replaces a selection and puts the caret after what it inserted', () => {
    expect(insertAtCaret('one two three', 4, 7, 'TWO', 4000)).toEqual({
      text: 'one TWO three',
      caret: 7,
      truncated: false,
    })
    expect(insertAtCaret('one two three', 7, 4, 'TWO', 4000).text).toBe('one TWO three')
  })

  it('inserts only what fits, reports it, and never passes the limit', () => {
    const result = insertAtCaret('abcd', 4, 4, 'efghijkl', 8)
    expect(result.truncated).toBe(true)
    expect(result.text.length).toBeLessThanOrEqual(8)
    expect(result.text).toBe('abcd efg')
    const full = insertAtCaret('abcdefgh', 8, 8, 'x', 8)
    expect(full).toEqual({ text: 'abcdefgh', caret: 8, truncated: true })
  })

  it('does not leave half of a surrogate pair at the cut', () => {
    const result = insertAtCaret('', 0, 0, 'ab😀', 3)
    expect(result.text).toBe('ab')
    expect(result.truncated).toBe(true)
  })
})
