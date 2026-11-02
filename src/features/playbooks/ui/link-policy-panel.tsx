'use client'

import { useLocale, useTranslations } from 'next-intl'
import { type FormEvent, type ReactNode, useState } from 'react'
import { allows, useWorkspaceRole } from '@/features/workspaces'
import { translateKey } from '@/shared/i18n/translate-key'
import { errorCopyKey } from '@/shared/lib/errors/error-copy'
import { formatAbsolute } from '@/shared/lib/format/date'
import type { ApiError } from '@/shared/lib/http/api-error'
import { Button } from '@/shared/ui/button'
import { Field } from '@/shared/ui/field'
import { Flash } from '@/shared/ui/flash'
import { Input } from '@/shared/ui/input'
import { Panel } from '@/shared/ui/panel'
import type { VersionHold } from '../api/link-policy'
import { limitsRequest } from '../model/limits-request'
import { useLinkPolicy } from '../model/use-link-policy'

function HoldNotice({
  hold,
  manages,
  releasing,
  onRelease,
  onWithdraw,
}: {
  hold: VersionHold
  manages: boolean
  releasing: boolean
  onRelease(): void
  onWithdraw(): void
}): ReactNode {
  const t = useTranslations('playbooks.link')
  const locale = useLocale()

  if (hold.held && hold.reason === 'policy') {
    return (
      <Flash tone="danger">
        <div className="flex flex-col gap-2">
          <span className="text-weight-medium">{t('heldByPolicy')}</span>
          <ul className="m-0 flex list-disc flex-col gap-1 pl-5">
            {hold.rules.map((rule) => (
              <li key={`${rule.step_index}-${rule.kind}-${rule.value}`}>
                {t('rule', { step: rule.step_index + 1, kind: rule.kind, value: rule.value })}
              </li>
            ))}
          </ul>
        </div>
      </Flash>
    )
  }
  if (hold.held) {
    return (
      <Flash tone="danger">
        <div className="flex flex-col items-start gap-3">
          <span>{t('heldByReview', { verdict: hold.verdict ?? '' })}</span>
          {manages && hold.releasable ? (
            <Button size="small" loading={releasing} onClick={onRelease}>
              {t('release')}
            </Button>
          ) : null}
        </div>
      </Flash>
    )
  }
  if (hold.released_at !== null) {
    return (
      <Flash tone="warning">
        <div className="flex flex-col items-start gap-3">
          <span>
            {t('released', {
              name: hold.released_by ?? t('someone'),
              date: formatAbsolute(hold.released_at, locale),
            })}
          </span>
          {manages ? (
            <Button size="small" loading={releasing} onClick={onWithdraw}>
              {t('withdraw')}
            </Button>
          ) : null}
        </div>
      </Flash>
    )
  }
  return null
}

export type LinkPolicyPanelProps = { versionId: string; workspaceId: string | undefined }

export function LinkPolicyPanel({ versionId, workspaceId }: LinkPolicyPanelProps): ReactNode {
  const t = useTranslations('playbooks.link')
  const root = useTranslations()
  const locale = useLocale()
  const role = useWorkspaceRole(workspaceId)
  const view = useLinkPolicy(versionId)
  const [expires, setExpires] = useState('')
  const [uses, setUses] = useState('')
  const [editing, setEditing] = useState(false)
  const request = limitsRequest(expires, uses)

  const messageOf = (error: ApiError | null): string | undefined => {
    if (error === null) return undefined
    if (error.code === 'limits_loosened') return error.message
    return translateKey(root, errorCopyKey(error, 'generic'))
  }
  const submit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault()
    if (request === null) return
    view.save(request, () => {
      setExpires('')
      setUses('')
    })
  }

  const limits = view.limits
  if (view.hold === undefined || limits === undefined) return null
  const limited = limits.expires_at !== null || limits.max_pulls !== null
  const edits = allows(role, 'edit')
  if (!limited && !edits && !view.hold.held && view.hold.released_at === null) return null

  const summary = [
    limits.expires_at === null
      ? t('neverExpires')
      : t('expiresOn', { when: formatAbsolute(limits.expires_at, locale) }),
    limits.max_pulls === null
      ? t('unlimited')
      : t('usesOf', { used: limits.pulls_used, max: limits.max_pulls }),
  ].join(' · ')

  return (
    <Panel as="section" className="overflow-hidden">
      <div className="flex flex-col gap-4 px-5 py-4">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="m-0 text-title-small">{t('title')}</h2>
          <span className="text-body-small text-fg-muted">{summary}</span>
          {edits ? (
            <Button
              size="small"
              className="ml-auto"
              aria-expanded={editing}
              onClick={() => setEditing((open) => !open)}
            >
              {editing ? t('closeLimits') : t('setLimits')}
            </Button>
          ) : null}
        </div>
        <HoldNotice
          hold={view.hold}
          manages={allows(role, 'manage')}
          releasing={view.releasing}
          onRelease={view.release}
          onWithdraw={view.withdraw}
        />
        {view.releaseError === null ? null : (
          <Flash tone="danger">{messageOf(view.releaseError)}</Flash>
        )}
        {edits && editing ? (
          <form onSubmit={submit} className="flex flex-col gap-3 sm:flex-row sm:items-start">
            <div className="min-w-0 flex-1">
              <Field label={t('expiresAt')} error={messageOf(view.saveError)}>
                <Input
                  type="datetime-local"
                  value={expires}
                  onChange={(event) => setExpires(event.target.value)}
                />
              </Field>
            </div>
            <div className="sm:w-40">
              <Field label={t('maxUses')}>
                <Input
                  type="number"
                  min={1}
                  value={uses}
                  placeholder={limits.max_pulls === null ? '' : String(limits.max_pulls)}
                  onChange={(event) => setUses(event.target.value)}
                />
              </Field>
            </div>
            <div>
              <span
                aria-hidden="true"
                className="invisible mb-1.5 hidden text-body-medium sm:block"
              >
                {t('tighten')}
              </span>
              <Button type="submit" size="large" loading={view.saving} disabled={request === null}>
                {t('tighten')}
              </Button>
            </div>
          </form>
        ) : null}
        {edits && editing ? (
          <p className="m-0 text-body-small text-fg-muted">{t('onlyTighten')}</p>
        ) : null}
      </div>
    </Panel>
  )
}
