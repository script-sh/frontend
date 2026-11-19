import { describe, expect, it } from 'vitest'
import { isPinned } from './scroll-pin'

describe('isPinned', () => {
  it('holds up to 80 px from the end and lets go one pixel later', () => {
    expect(isPinned({ scrollTop: 520, scrollHeight: 1000, clientHeight: 400 })).toBe(true)
    expect(isPinned({ scrollTop: 519, scrollHeight: 1000, clientHeight: 400 })).toBe(false)
  })

  it('is pinned when the content fits and when the page overscrolls past the end', () => {
    expect(isPinned({ scrollTop: 0, scrollHeight: 300, clientHeight: 400 })).toBe(true)
    expect(isPinned({ scrollTop: 640, scrollHeight: 1000, clientHeight: 400 })).toBe(true)
  })

  it('takes the threshold as an argument', () => {
    expect(isPinned({ scrollTop: 0, scrollHeight: 500, clientHeight: 400 }, 99)).toBe(false)
    expect(isPinned({ scrollTop: 0, scrollHeight: 500, clientHeight: 400 }, 100)).toBe(true)
  })
})
