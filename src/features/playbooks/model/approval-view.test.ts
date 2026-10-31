import { describe, expect, it } from 'vitest'
import type { VersionApproval } from '../api/approval'
import { approvalView } from './approval-view'

const base: VersionApproval = {
  state: 'approved',
  requested_by: null,
  requested_at: null,
  decided_by: null,
  decided_at: null,
  reason: null,
  can_decide: false,
}

describe('approvalView', () => {
  it('says nothing about a version published without four-eyes', () => {
    expect(approvalView(base)).toBe('none')
  })

  it('offers the buttons only to somebody the server lets decide', () => {
    expect(approvalView({ ...base, state: 'pending' })).toBe('waiting')
    expect(approvalView({ ...base, state: 'pending', can_decide: true })).toBe('decide')
  })
})
