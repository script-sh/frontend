import { describe, expect, it } from 'vitest'
import { exceedsTagLimit, isValidTag, MAX_TAGS, mergeTags, splitTagInput } from './tag-input'

describe('tag input', () => {
  it('splits on commas and whitespace and folds case, so a pasted list becomes tags', () => {
    expect(splitTagInput(' Web, db  CI-CD,,')).toEqual(['web', 'db', 'ci-cd'])
  })

  it('collapses spellings of one tag when merging, and keeps the set sorted', () => {
    expect(mergeTags(['web'], splitTagInput('WEB db'))).toEqual(['db', 'web'])
  })

  it('counts distinct tags against the limit', () => {
    const ten = Array.from({ length: MAX_TAGS }, (_, index) => `t${index}`)

    expect(exceedsTagLimit([...ten, 't0'])).toBe(false)
    expect(exceedsTagLimit([...ten, 'one-more'])).toBe(true)
  })

  it.each(['-lead', 'under_score', 'ünï', 'a'.repeat(33)])(
    'refuses %s as the server would',
    (tag) => {
      expect(isValidTag(tag)).toBe(false)
    },
  )
})
