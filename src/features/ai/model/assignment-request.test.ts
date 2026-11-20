import { describe, expect, it } from 'vitest'
import { assignmentRequest, failedOutcome, transcriptionRequest } from './assignment-request'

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

describe('transcriptionRequest', () => {
  it('holds the price bounds and never carries a token field', () => {
    expect(transcriptionRequest('p', 'm', '0.00601')).toBeNull()
    expect(transcriptionRequest('p', 'm', '1000000')).toBeNull()
    expect(transcriptionRequest('p', 'm', '-1')).toBeNull()
    expect(transcriptionRequest('p', 'm', '0.006')).toEqual({
      provider_id: 'p',
      model: 'm',
      usd_per_minute: '0.006',
    })
  })

  it('sends no price when the field is empty, so the server can refuse a budget without one', () => {
    expect(transcriptionRequest('p', ' m ', '  ')).toEqual({ provider_id: 'p', model: 'm' })
    expect(transcriptionRequest('', 'm', '')).toBeNull()
  })
})

describe('failedOutcome', () => {
  it('reads the outcome the server names on the model field, and no unknown code', () => {
    expect(failedOutcome([{ field: 'model', code: 'model_rejected' }])).toBe('model_rejected')
    expect(failedOutcome([{ field: 'model', code: 'something_new' }])).toBeNull()
    expect(failedOutcome([{ field: 'name', code: 'invalid_key' }])).toBeNull()
  })
})
