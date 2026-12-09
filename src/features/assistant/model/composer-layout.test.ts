import { describe, expect, it } from 'vitest'
import { composerSize } from '@/shared/ui/chat-composer-size'
import { composerAction } from './composer-layout'

describe('composerSize', () => {
  it('follows the content up to 40% of the viewport and scrolls inside beyond it', () => {
    expect(composerSize(32, 1000)).toEqual({ height: 32, scrolls: false })
    expect(composerSize(400, 1000)).toEqual({ height: 400, scrolls: false })
    expect(composerSize(401, 1000)).toEqual({ height: 400, scrolls: true })
  })

  it('floors the limit to whole pixels', () => {
    expect(composerSize(500, 801)).toEqual({ height: 320, scrolls: true })
  })
})

describe('composerAction', () => {
  it('is Send for any non-space text and for an empty box nobody can dictate into', () => {
    expect(composerAction('hi', true)).toBe('send')
    expect(composerAction('', false)).toBe('send')
    expect(composerAction('   \n', false)).toBe('send')
  })

  it('is the microphone only for an empty or whitespace box that can dictate', () => {
    expect(composerAction('', true)).toBe('dictate')
    expect(composerAction(' \n\t ', true)).toBe('dictate')
  })
})
