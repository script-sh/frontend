'use client'

import { useQuery } from '@tanstack/react-query'
import { useLocale, useTranslations } from 'next-intl'
import { type FormEvent, type ReactNode, useState } from 'react'
import { routes } from '@/shared/config/routes'
import { translateKey } from '@/shared/i18n/translate-key'
import { formatRelative } from '@/shared/lib/format/date'
import type { ApiError } from '@/shared/lib/http/api-error'
import { queryKeys } from '@/shared/lib/query/query-keys'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { CopyButton } from '@/shared/ui/copy-button'
import { Field } from '@/shared/ui/field'
import { Flash } from '@/shared/ui/flash'
import { IconTrash } from '@/shared/ui/icon'
import { Input } from '@/shared/ui/input'
import { Link } from '@/shared/ui/link'
import { Select } from '@/shared/ui/select'
import { Skeleton } from '@/shared/ui/skeleton'
import {
  ACTIVITY_PAGE,
  type AnalysisGate,
  type DenyKind,
  type DenyRule,
  getPendingApprovals,
  type WorkspacePolicy,
} from '../api/policy'
import { activityLine } from '../model/activity-line'
import { workspaceErrorKey } from '../model/error-message'
import {
  useWorkspaceActivity,
  useWorkspaceIpRules,
  useWorkspacePolicy,
} from '../model/use-workspace-policy'

const SECTION =
  'flex flex-col gap-4 rounded-large border border-border-default bg-default p-5 shadow-[var(--shadow-resting-medium)] sm:p-6'
const KINDS: readonly DenyKind[] = ['module', 'package', 'command']
const GATES: readonly AnalysisGate[] = ['off', 'high', 'critical']

function useMessage(): (error: ApiError | null) => string | undefined {
  const root = useTranslations()
  return (error) => {
    if (error === null) return undefined
    if (error.code === 'invalid_cidr' || error.code === 'invalid_policy') return error.message
    return translateKey(root, workspaceErrorKey(error))
  }
}

function PolicyForm({
  saved,
  saving,
  error,
  onSave,
}: {
  saved: WorkspacePolicy
  saving: boolean
  error: ApiError | null
  onSave(policy: WorkspacePolicy): void
}): ReactNode {
  const t = useTranslations('workspaces.policy')
  const message = useMessage()
  const [denylist, setDenylist] = useState<DenyRule[]>(saved.denylist)
  const [gate, setGate] = useState<AnalysisGate>(saved.analysis_gate)
  const [fourEyes, setFourEyes] = useState(saved.four_eyes)
  const [kind, setKind] = useState<DenyKind>('module')
  const [value, setValue] = useState('')
  const changed =
    gate !== saved.analysis_gate ||
    fourEyes !== saved.four_eyes ||
    JSON.stringify(denylist) !== JSON.stringify(saved.denylist)

  const addRule = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault()
    const text = value.trim()
    if (text === '' || denylist.some((rule) => rule.kind === kind && rule.value === text)) return
    setDenylist([...denylist, { kind, value: text }])
    setValue('')
  }

  return (
    <>
      {denylist.length === 0 ? (
        <p className="m-0 text-body-small text-fg-subtle">{t('emptyDenylist')}</p>
      ) : (
        <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
          {denylist.map((rule) => (
            <li
              key={`${rule.kind}:${rule.value}`}
              className="flex items-center gap-1.5 rounded-full border border-border-default py-0.5 pr-1 pl-3 text-body-small"
            >
              <span className="text-fg-muted">{t(`kinds.${rule.kind}`)}</span>
              <code className="font-mono">{rule.value}</code>
              <Button
                variant="invisible"
                size="small"
                aria-label={t('removeRule', { value: rule.value })}
                onClick={() => setDenylist(denylist.filter((other) => other !== rule))}
              >
                <IconTrash />
              </Button>
            </li>
          ))}
        </ul>
      )}
      <form onSubmit={addRule} className="flex flex-col gap-3 sm:flex-row sm:items-start">
        <div className="sm:w-40">
          <Field label={t('kind')}>
            <Select
              size="large"
              value={kind}
              options={KINDS.map((option) => ({ value: option, label: t(`kinds.${option}`) }))}
              onChange={(event) => setKind(event.target.value as DenyKind)}
            />
          </Field>
        </div>
        <div className="min-w-0 flex-1">
          <Field label={t('value')}>
            <Input
              value={value}
              maxLength={128}
              monospace
              autoComplete="off"
              spellCheck={false}
              placeholder={t(`placeholders.${kind}`)}
              onChange={(event) => setValue(event.target.value)}
            />
          </Field>
        </div>
        <div>
          <span aria-hidden="true" className="invisible mb-1.5 hidden text-body-medium sm:block">
            {t('addRule')}
          </span>
          <Button type="submit" size="large" disabled={value.trim() === ''}>
            {t('addRule')}
          </Button>
        </div>
      </form>
      <div className="sm:w-72">
        <Field label={t('gate')} description={t('gateHint')} descriptionBelow>
          <Select
            size="large"
            value={gate}
            options={GATES.map((option) => ({ value: option, label: t(`gates.${option}`) }))}
            onChange={(event) => setGate(event.target.value as AnalysisGate)}
          />
        </Field>
      </div>
      <label className="flex cursor-pointer items-start gap-3">
        <input
          type="checkbox"
          className="mt-1 size-4 accent-[var(--fgColor-default)]"
          checked={fourEyes}
          onChange={(event) => setFourEyes(event.target.checked)}
        />
        <span className="flex flex-col gap-0.5">
          <span className="text-body-medium text-weight-medium">{t('fourEyes')}</span>
          <span className="text-body-small text-fg-muted">{t('fourEyesHint')}</span>
        </span>
      </label>
      {error === null ? null : <Flash tone="danger">{message(error)}</Flash>}
      <div>
        <Button
          variant="primary"
          loading={saving}
          disabled={!changed}
          onClick={() => onSave({ denylist, analysis_gate: gate, four_eyes: fourEyes })}
        >
          {t('save')}
        </Button>
      </div>
    </>
  )
}

export function PolicySection({ workspaceId }: { workspaceId: string }): ReactNode {
  const t = useTranslations('workspaces.policy')
  const view = useWorkspacePolicy(workspaceId)

  return (
    <section className={SECTION}>
      <div className="flex flex-col gap-1">
        <h2 className="m-0 text-title-small">{t('section')}</h2>
        <p className="m-0 text-body-small text-fg-muted">{t('intro')}</p>
      </div>
      {view.policy === undefined ? (
        <Skeleton height={96} radius="medium" />
      ) : (
        <PolicyForm
          key={JSON.stringify(view.policy)}
          saved={view.policy}
          saving={view.saving}
          error={view.saveError}
          onSave={view.save}
        />
      )}
    </section>
  )
}

export function NetworkRulesSection({ workspaceId }: { workspaceId: string }): ReactNode {
  const t = useTranslations('workspaces.network')
  const copy = useTranslations('common.copy')
  const message = useMessage()
  const view = useWorkspaceIpRules(workspaceId)
  const [mode, setMode] = useState<'allow' | 'deny'>('deny')
  const [cidr, setCidr] = useState('')

  const submit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault()
    if (cidr.trim() === '') return
    view.add({ mode, cidr: cidr.trim() }, () => setCidr(''))
  }

  return (
    <section className={SECTION}>
      <div className="flex flex-col gap-1">
        <h2 className="m-0 text-title-small">{t('section')}</h2>
        <p className="m-0 text-body-small text-fg-muted">{t('intro')}</p>
      </div>
      {view.rules === undefined ? (
        <Skeleton height={48} radius="medium" />
      ) : view.rules.length === 0 ? (
        <p className="m-0 text-body-small text-fg-subtle">{t('empty')}</p>
      ) : (
        <ul className="m-0 flex list-none flex-col divide-y divide-[var(--borderColor-muted)] rounded-medium border border-border-default p-0">
          {view.rules.map((rule) => (
            <li key={rule.id} className="flex items-center gap-3 px-4 py-2.5">
              <Badge tone={rule.mode === 'deny' ? 'attention' : 'success'}>{t(rule.mode)}</Badge>
              <code className="min-w-0 flex-1 truncate font-mono text-body-medium">
                {rule.cidr}
              </code>
              <CopyButton value={rule.cidr} label={copy('value', { value: rule.cidr })} />
              <Button
                variant="invisible"
                size="small"
                aria-label={t('remove', { cidr: rule.cidr })}
                loading={view.removingId === rule.id}
                onClick={() => view.remove(rule.id)}
              >
                <IconTrash />
              </Button>
            </li>
          ))}
        </ul>
      )}
      <form onSubmit={submit} className="flex flex-col gap-3 sm:flex-row sm:items-start">
        <div className="sm:w-40">
          <Field label={t('mode')}>
            <Select
              size="large"
              value={mode}
              options={[
                { value: 'deny', label: t('deny') },
                { value: 'allow', label: t('allow') },
              ]}
              onChange={(event) => setMode(event.target.value === 'allow' ? 'allow' : 'deny')}
            />
          </Field>
        </div>
        <div className="min-w-0 flex-1">
          <Field label={t('cidr')} error={message(view.addError)}>
            <Input
              value={cidr}
              placeholder="203.0.113.0/24"
              monospace
              autoComplete="off"
              spellCheck={false}
              invalid={view.addError !== null}
              onChange={(event) => setCidr(event.target.value)}
            />
          </Field>
        </div>
        <div>
          <span aria-hidden="true" className="invisible mb-1.5 hidden text-body-medium sm:block">
            {t('add')}
          </span>
          <Button type="submit" size="large" loading={view.adding} disabled={cidr.trim() === ''}>
            {t('add')}
          </Button>
        </div>
      </form>
      <p className="m-0 text-body-small text-fg-muted">{t('denyWins')}</p>
    </section>
  )
}

export function ActivitySection({ workspaceId }: { workspaceId: string }): ReactNode {
  const t = useTranslations('workspaces.activity')
  const root = useTranslations()
  const locale = useLocale()
  const view = useWorkspaceActivity(workspaceId)
  const pages = Math.max(1, Math.ceil(view.total / ACTIVITY_PAGE))

  return (
    <section className={SECTION}>
      <div className="flex flex-col gap-1">
        <h2 className="m-0 text-title-small">{t('section')}</h2>
        <p className="m-0 text-body-small text-fg-muted">{t('intro')}</p>
      </div>
      {view.entries === undefined ? (
        <Skeleton height={96} radius="medium" />
      ) : view.entries.length === 0 ? (
        <p className="m-0 text-body-small text-fg-subtle">{t('empty')}</p>
      ) : (
        <ul className="m-0 flex list-none flex-col divide-y divide-[var(--borderColor-muted)] rounded-medium border border-border-default p-0">
          {view.entries.map((entry) => {
            const line = activityLine(entry)
            return (
              <li key={entry.id} className="flex items-baseline gap-3 px-4 py-2.5 text-body-small">
                <span className="text-weight-medium">{entry.actor ?? t('someone')}</span>
                <span className="min-w-0 flex-1 text-fg-muted">
                  {line.key === null ? entry.action : translateKey(root, line.key, line.values)}
                </span>
                <time dateTime={entry.created_at} className="shrink-0 text-fg-subtle">
                  {formatRelative(entry.created_at, locale)}
                </time>
              </li>
            )
          })}
        </ul>
      )}
      {pages > 1 ? (
        <div className="flex items-center gap-3 text-body-small">
          <Button
            size="small"
            disabled={view.page === 0}
            onClick={() => view.setPage(view.page - 1)}
          >
            {t('newer')}
          </Button>
          <span className="text-fg-muted">{t('page', { page: view.page + 1, pages })}</span>
          <Button
            size="small"
            disabled={view.page + 1 >= pages}
            onClick={() => view.setPage(view.page + 1)}
          >
            {t('older')}
          </Button>
        </div>
      ) : null}
    </section>
  )
}

export function PendingApprovalsSection({ workspaceId }: { workspaceId: string }): ReactNode {
  const t = useTranslations('workspaces.approvals')
  const locale = useLocale()
  const query = useQuery({
    queryKey: queryKeys.workspaceApprovals(workspaceId),
    queryFn: () => getPendingApprovals(workspaceId),
  })
  const items = query.data?.items
  if (items === undefined || items.length === 0) return null

  return (
    <section className={SECTION}>
      <div className="flex flex-col gap-1">
        <h2 className="m-0 flex items-center gap-2 text-title-small">
          {t('section')}
          <Badge tone="attention">{items.length}</Badge>
        </h2>
        <p className="m-0 text-body-small text-fg-muted">{t('intro')}</p>
      </div>
      <ul className="m-0 flex list-none flex-col divide-y divide-[var(--borderColor-muted)] rounded-medium border border-border-default p-0">
        {items.map((item) => (
          <li
            key={item.version_id}
            className="flex items-baseline gap-3 px-4 py-2.5 text-body-small"
          >
            <Link href={routes.playbookVersion(item.playbook_id, item.version_id)}>
              {t('version', { title: item.playbook_title, number: item.version_number })}
            </Link>
            <span className="min-w-0 flex-1 text-fg-muted">
              {t('by', { name: item.requested_by ?? t('someone') })}
            </span>
            <time dateTime={item.requested_at} className="shrink-0 text-fg-subtle">
              {formatRelative(item.requested_at, locale)}
            </time>
          </li>
        ))}
      </ul>
    </section>
  )
}
