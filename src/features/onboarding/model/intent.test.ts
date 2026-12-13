import { describe, expect, it } from 'vitest'
import { intentChoices, welcomeDue } from './intent'

describe('welcomeDue', () => {
  it('asks only a person who has not answered and did not arrive through an invitation', () => {
    expect(welcomeDue(null, false)).toBe(true)
    expect(welcomeDue('solo', false)).toBe(false)
    expect(welcomeDue(null, true)).toBe(false)
  })

  it('does not ask while the answer is unknown', () => {
    expect(welcomeDue(undefined, false)).toBe(false)
  })
})

describe('intentChoices', () => {
  it('hides the company card when Console is not configured', () => {
    expect(intentChoices(false)).toEqual(['solo', 'team'])
    expect(intentChoices(true)).toEqual(['solo', 'team', 'company'])
  })
})
