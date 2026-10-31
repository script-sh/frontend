import type { VersionApproval } from '../api/approval'

export type ApprovalView = 'none' | 'waiting' | 'decide' | 'rejected' | 'approved'

export function approvalView(approval: VersionApproval): ApprovalView {
  if (approval.state === 'rejected') return 'rejected'
  if (approval.state === 'pending') return approval.can_decide ? 'decide' : 'waiting'
  return approval.decided_by === null ? 'none' : 'approved'
}
