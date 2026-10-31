'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useLocale, useTranslations } from 'next-intl'
import { type ReactNode, useState } from 'react'
import { translateKey } from '@/shared/i18n/translate-key'
import { errorCopyKey } from '@/shared/lib/errors/error-copy'
import { formatAbsolute } from '@/shared/lib/format/date'
import { ApiError } from '@/shared/lib/http/api-error'
import { normalizeThrown } from '@/shared/lib/http/normalize-error'
import { queryKeys } from '@/shared/lib/query/query-keys'
import { Button } from '@/shared/ui/button'
import { Field } from '@/shared/ui/field'
import { Flash } from '@/shared/ui/flash'
import { Input } from '@/shared/ui/input'
import { getApproval, postDecision } from '../api/approval'
import { approvalView } from '../model/approval-view'

export function ApprovalNotice({ versionId }: { versionId: string }): ReactNode {
  const t = useTranslations('playbooks.approval')
  const root = useTranslations()
  const locale = useLocale()
  const queryClient = useQueryClient()
  const [reason, setReason] = useState('')
  const query = useQuery({
    queryKey: queryKeys.versionApproval(versionId),
    queryFn: () => getApproval(versionId),
  })
  const decide = useMutation({
    mutationFn: (decision: 'approve' | 'reject') =>
      postDecision(versionId, reason.trim() === '' ? { decision } : { decision, reason }),
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.versionApproval(versionId) })
      void queryClient.invalidateQueries({ queryKey: ['workspace-approvals'] })
    },
  })

  const approval = query.data
  if (approval === undefined) return null
  const view = approvalView(approval)
  if (view === 'none') return null
  const asker = approval.requested_by ?? t('someone')
  const decider = approval.decided_by ?? t('someone')
  const error =
    decide.error === null
      ? null
      : ApiError.is(decide.error)
        ? decide.error
        : normalizeThrown(decide.error)

  if (view === 'approved') {
    return (
      <p className="m-0 text-body-small text-fg-muted">
        {t('approved', {
          name: decider,
          date: approval.decided_at === null ? '' : formatAbsolute(approval.decided_at, locale),
        })}
      </p>
    )
  }
  if (view === 'rejected') {
    return (
      <Flash tone="danger">
        <div className="flex flex-col gap-1">
          <span className="text-weight-medium">{t('rejected', { name: decider })}</span>
          {approval.reason === null ? null : <span>{approval.reason}</span>}
        </div>
      </Flash>
    )
  }
  return (
    <Flash tone="warning">
      <div className="flex flex-col gap-3">
        <span>{t(view === 'decide' ? 'decide' : 'waiting', { name: asker })}</span>
        {view === 'decide' ? (
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="min-w-0 flex-1">
              <Field
                label={t('reason')}
                error={
                  error === null ? undefined : translateKey(root, errorCopyKey(error, 'generic'))
                }
              >
                <Input
                  size="medium"
                  value={reason}
                  maxLength={500}
                  onChange={(event) => setReason(event.target.value)}
                />
              </Field>
            </div>
            <div className="flex gap-2">
              <Button
                variant="primary"
                loading={decide.isPending && decide.variables === 'approve'}
                onClick={() => decide.mutate('approve')}
              >
                {t('approve')}
              </Button>
              <Button
                variant="danger"
                loading={decide.isPending && decide.variables === 'reject'}
                onClick={() => decide.mutate('reject')}
              >
                {t('reject')}
              </Button>
            </div>
          </div>
        ) : null}
      </div>
    </Flash>
  )
}
