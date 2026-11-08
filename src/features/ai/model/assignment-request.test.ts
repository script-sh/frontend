import { describe, expect, it } from 'vitest'
import { assignmentRequest, failedOutcome } from './assignment-request'

describe('assignmentRequest', () => {
  it('holds the same token bounds as the server, so a save never fails on them after a paid test', () => {
    expect(assignmentRequest('p', 'm', '255')).toBeNull()
    expect(assignmentRequest('p', 'm', '32001')).toBeNull()
    expect(assignmentRequest('p', 'm', '4096.5')).toBeNull()
    expect(assignmentRequest('p', ' m ', '256')).toEqual({
      provider_id: 'p',
      model: 'm',
      max_output_tokens: 256,
    })
  })

  it('asks for a provider and a model', () => {
    expect(assignmentRequest('', 'm', '4096')).toBeNull()
    expect(assignmentRequest('p', '  ', '4096')).toBeNull()
  })
})

describe('failedOutcome', () => {
  it('reads the outcome the server names on the model field, and no unknown code', () => {
    expect(failedOutcome([{ field: 'model', code: 'model_rejected' }])).toBe('model_rejected')
    expect(failedOutcome([{ field: 'model', code: 'something_new' }])).toBeNull()
    expect(failedOutcome([{ field: 'name', code: 'invalid_key' }])).toBeNull()
  })
})
