import { act, renderHook } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { EMPTY_PARTS, mergeParts } from './chat-parts'
import { done, person, tool } from './part-fixtures'
import { useFollowBottom } from './use-follow-bottom'

function scrollerAt(scrollTop: number): { current: HTMLDivElement } {
  const element = document.createElement('div')
  Object.defineProperty(element, 'scrollHeight', { value: 2000, configurable: true })
  Object.defineProperty(element, 'clientHeight', { value: 500, configurable: true })
  element.scrollTop = scrollTop
  return { current: element }
}

const partsOf = (...raws: Parameters<typeof mergeParts>[1][number][]) =>
  mergeParts(EMPTY_PARTS, raws, 'stream').parts

describe('useFollowBottom', () => {
  it('does not move a scrolled-up view when an answer arrives, and flags it unseen', () => {
    const scroller = scrollerAt(100)
    const { result, rerender } = renderHook(
      ({ parts }) => useFollowBottom(scroller, parts, 's', true),
      { initialProps: { parts: partsOf(person(1)) } },
    )
    scroller.current.scrollTop = 100
    scroller.current.scrollTop = 100
    act(() => result.current.onScroll())
    expect(result.current.pinned).toBe(false)
    rerender({ parts: partsOf(person(1), tool(2, 1)) })
    expect(scroller.current.scrollTop).toBe(100)
    expect(result.current.unseen).toBe(true)
  })

  it('follows new parts while pinned and does not flag them', () => {
    const scroller = scrollerAt(1500)
    const { result, rerender } = renderHook(
      ({ parts }) => useFollowBottom(scroller, parts, 's', true),
      { initialProps: { parts: partsOf(person(1)) } },
    )
    act(() => result.current.onScroll())
    rerender({ parts: partsOf(person(1), tool(2, 1)) })
    expect(scroller.current.scrollTop).toBe(2000)
    expect(result.current.unseen).toBe(false)
  })

  it('scrolls to the new message when the person sends from far up, and re-pins', () => {
    const scroller = scrollerAt(100)
    const { result, rerender } = renderHook(
      ({ parts }) => useFollowBottom(scroller, parts, 's', false),
      { initialProps: { parts: partsOf(person(1), done(2, 1)) } },
    )
    scroller.current.scrollTop = 100
    act(() => result.current.onScroll())
    expect(result.current.pinned).toBe(false)
    rerender({ parts: partsOf(person(1), done(2, 1), person(3)) })
    expect(scroller.current.scrollTop).toBe(2000)
    expect(result.current.pinned).toBe(true)
  })

  it('jump re-pins and clears the dot', () => {
    const scroller = scrollerAt(100)
    const { result, rerender } = renderHook(
      ({ parts }) => useFollowBottom(scroller, parts, 's', true),
      { initialProps: { parts: partsOf(person(1)) } },
    )
    scroller.current.scrollTop = 100
    act(() => result.current.onScroll())
    rerender({ parts: partsOf(person(1), tool(2, 1)) })
    act(() => result.current.jump())
    expect(result.current.pinned).toBe(true)
    expect(result.current.unseen).toBe(false)
    expect(scroller.current.scrollTop).toBe(2000)
  })
})
