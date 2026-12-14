'use client'

import { useLocale, useTranslations } from 'next-intl'
import { type ReactNode, useState } from 'react'
import { translateKey } from '@/shared/i18n/translate-key'
import { errorCopyKey } from '@/shared/lib/errors/error-copy'
import { formatRelative } from '@/shared/lib/format/date'
import { ApiError } from '@/shared/lib/http/api-error'
import { normalizeThrown } from '@/shared/lib/http/normalize-error'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { ConfirmDialog } from '@/shared/ui/confirm-dialog'
import { Field } from '@/shared/ui/field'
import { Flash } from '@/shared/ui/flash'
import { Input } from '@/shared/ui/input'
import { Panel, PanelHeader } from '@/shared/ui/panel'
import { Select } from '@/shared/ui/select'
import { Skeleton } from '@/shared/ui/skeleton'
import { Textarea } from '@/shared/ui/textarea'
import { ALERT_METRICS, type AlertRule, SEVERITIES } from '../api/alerts'
import {
  draftOf,
  emptyDraft,
  hasMount,
  isMuted,
  isPercent,
  isSilent,
  problemOf,
  type RuleDraft,
  requestOf,
  selectorText,
} from '../model/rule-draft'
import {
  useAlertRules,
  useChangeRule,
  useCreateRule,
  useMuteRule,
  useRemoveRule,
} from '../model/use-alerts'

const MUTE_CHOICES = [60, 480, 1440, 10_080] as const

function useErrorText(): (error: unknown) => string {
  const root = useTranslations()
  return (error) =>
    translateKey(root, errorCopyKey(ApiError.is(error) ? error : normalizeThrown(error), 'generic'))
}

function unitOf(metric: AlertRule['metric']): string {
  if (isPercent(metric)) return '%'
  return metric === 'swap_mb' ? ' MB' : ''
}

function RuleForm({
  initial,
  editing,
  busy,
  error,
  onSubmit,
  onCancel,
}: {
  initial: RuleDraft
  editing: boolean
  busy: boolean
  error: string | null
  onSubmit(draft: RuleDraft): void
  onCancel(): void
}): ReactNode {
  const t = useTranslations('alerts.form')
  const metrics = useTranslations('alerts.metrics')
  const severities = useTranslations('alerts.severity')
  const [draft, setDraft] = useState(initial)
  const [shownProblem, setShownProblem] = useState<ReturnType<typeof problemOf>>(null)
  const set = (change: Partial<RuleDraft>): void =>
    setDraft((current) => ({ ...current, ...change }))
  const silent = isSilent(draft.metric)

  return (
    <form
      className="flex flex-col gap-4 border-border-muted border-t px-5 py-4"
      onSubmit={(event) => {
        event.preventDefault()
        const problem = problemOf(draft)
        setShownProblem(problem)
        if (problem === null) onSubmit(draft)
      }}
    >
      <div className="grid gap-4 md:grid-cols-2">
        <Field label={t('name')} error={shownProblem === 'name' ? t('problems.name') : undefined}>
          <Input
            size="medium"
            value={draft.name}
            maxLength={100}
            onChange={(event) => set({ name: event.target.value })}
          />
        </Field>
        <Field label={t('metric')}>
          {editing ? (
            <p className="m-0 text-body-medium">{metrics(draft.metric)}</p>
          ) : (
            <Select
              size="medium"
              value={draft.metric}
              options={ALERT_METRICS.map((metric) => ({ value: metric, label: metrics(metric) }))}
              onChange={(event) => {
                const metric = ALERT_METRICS.find((item) => item === event.target.value)
                if (metric !== undefined) set({ metric })
              }}
            />
          )}
        </Field>
      </div>
      {silent ? (
        <p className="m-0 text-body-small text-fg-muted">{t('silentHint')}</p>
      ) : (
        <div className="grid gap-4 md:grid-cols-3">
          <Field label={t('operator')}>
            <Select
              size="medium"
              value={draft.operator}
              options={[
                { value: '>', label: t('above') },
                { value: '<', label: t('below') },
              ]}
              onChange={(event) => set({ operator: event.target.value === '<' ? '<' : '>' })}
            />
          </Field>
          <Field
            label={t('threshold', { unit: unitOf(draft.metric).trim() })}
            error={
              shownProblem === 'threshold'
                ? t('problems.threshold')
                : shownProblem === 'range'
                  ? t('problems.range')
                  : undefined
            }
          >
            <Input
              size="medium"
              inputMode="decimal"
              value={draft.threshold}
              onChange={(event) => set({ threshold: event.target.value })}
            />
          </Field>
          <Field
            label={t('forMinutes')}
            error={shownProblem === 'minutes' ? t('problems.minutes') : undefined}
          >
            <Input
              size="medium"
              inputMode="numeric"
              value={draft.forMinutes}
              onChange={(event) => set({ forMinutes: event.target.value })}
            />
          </Field>
        </div>
      )}
      <div className="grid gap-4 md:grid-cols-2">
        <Field label={t('severity')}>
          <Select
            size="medium"
            value={draft.severity}
            options={SEVERITIES.map((severity) => ({
              value: severity,
              label: severities(severity),
            }))}
            onChange={(event) => {
              const severity = SEVERITIES.find((item) => item === event.target.value)
              if (severity !== undefined) set({ severity })
            }}
          />
        </Field>
        {hasMount(draft.metric) ? (
          <Field
            label={t('mount')}
            description={t('mountHint')}
            error={shownProblem === 'mount' ? t('problems.mount') : undefined}
          >
            <Input
              size="medium"
              monospace
              value={draft.mount}
              maxLength={200}
              placeholder="/"
              onChange={(event) => set({ mount: event.target.value })}
            />
          </Field>
        ) : null}
      </div>
      <Field label={t('selector')} description={t('selectorHint')}>
        <Textarea
          monospace
          minRows={2}
          value={draft.selector}
          onChange={(event) => set({ selector: event.target.value })}
        />
      </Field>
      {error === null ? null : <Flash tone="danger">{error}</Flash>}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" variant="primary" loading={busy}>
          {editing ? t('save') : t('add')}
        </Button>
        <Button onClick={onCancel}>{t('cancel')}</Button>
      </div>
    </form>
  )
}

function RuleSentence({ rule }: { rule: AlertRule }): ReactNode {
  const t = useTranslations('alerts')
  const metrics = useTranslations('alerts.metrics')
  if (isSilent(rule.metric)) return t('sentence.silent')
  const target = rule.mount === null ? '' : ` ${rule.mount}`
  return t('sentence.rule', {
    metric: `${metrics(rule.metric)}${target}`,
    operator: rule.operator,
    value: `${rule.threshold}${unitOf(rule.metric)}`,
    minutes: rule.for_minutes,
  })
}

function RuleRow({
  rule,
  canEdit,
  workspaceId,
  onEdit,
}: {
  rule: AlertRule
  canEdit: boolean
  workspaceId: string
  onEdit(): void
}): ReactNode {
  const t = useTranslations('alerts')
  const root = useTranslations()
  const locale = useLocale()
  const mute = useMuteRule(workspaceId)
  const remove = useRemoveRule(workspaceId)
  const [removing, setRemoving] = useState(false)
  const errorText = useErrorText()
  const muted = isMuted(rule)
  const selector = selectorText(rule.selector)
    .split('\n')
    .filter((line) => line !== '')
  const failure = mute.error ?? null

  return (
    <li className="flex flex-col gap-2 px-5 py-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-body-medium text-weight-semibold">{rule.name}</span>
        <Badge
          tone={
            rule.severity === 'critical'
              ? 'danger'
              : rule.severity === 'warning'
                ? 'attention'
                : 'neutral'
          }
        >
          {t(`severity.${rule.severity}`)}
        </Badge>
        {muted && rule.muted_until !== null ? (
          <Badge tone="neutral">
            {t('mutedUntil', { time: formatRelative(rule.muted_until, locale) })}
          </Badge>
        ) : null}
      </div>
      <p className="m-0 text-body-small text-fg-muted">
        <RuleSentence rule={rule} />
        {selector.length === 0 ? '' : ` · ${t('only', { labels: selector.join(', ') })}`}
      </p>
      {failure === null ? null : <Flash tone="danger">{errorText(failure)}</Flash>}
      {canEdit ? (
        <div className="flex flex-wrap items-center gap-2">
          <Button onClick={onEdit}>{t('edit')}</Button>
          {muted ? (
            <Button
              loading={mute.isPending}
              onClick={() => mute.mutate({ id: rule.id, minutes: 0 })}
            >
              {t('unmute')}
            </Button>
          ) : (
            <Select
              size="medium"
              aria-label={t('mute.label')}
              value=""
              disabled={mute.isPending}
              options={[
                { value: '', label: t('mute.placeholder') },
                ...MUTE_CHOICES.map((minutes) => ({
                  value: String(minutes),
                  label: t(`mute.for${minutes}`),
                })),
              ]}
              onChange={(event) => {
                const minutes = Number(event.target.value)
                if (Number.isInteger(minutes) && minutes > 0) mute.mutate({ id: rule.id, minutes })
              }}
            />
          )}
          <Button variant="danger" onClick={() => setRemoving(true)}>
            {t('remove')}
          </Button>
        </div>
      ) : null}
      <ConfirmDialog
        open={removing}
        onOpenChange={setRemoving}
        title={t('removeTitle', { name: rule.name })}
        description={t('removeBody')}
        confirmLabel={t('remove')}
        cancelLabel={root('common.cancel')}
        tone="danger"
        busy={remove.isPending}
        error={remove.error === null ? null : errorText(remove.error)}
        onConfirm={() => remove.mutate(rule.id, { onSuccess: () => setRemoving(false) })}
      />
    </li>
  )
}

export function AlertsSection({
  workspaceId,
  canEdit,
}: {
  workspaceId: string
  canEdit: boolean
}): ReactNode {
  const t = useTranslations('alerts')
  const rules = useAlertRules(workspaceId)
  const create = useCreateRule(workspaceId)
  const change = useChangeRule(workspaceId)
  const errorText = useErrorText()
  const [adding, setAdding] = useState(false)
  const [editing, setEditing] = useState<AlertRule | null>(null)

  return (
    <Panel>
      <PanelHeader
        title={t('title')}
        description={t('subtitle')}
        actions={
          canEdit && !adding && editing === null ? (
            <Button variant="primary" onClick={() => setAdding(true)}>
              {t('add')}
            </Button>
          ) : undefined
        }
      />
      {rules.error !== null ? (
        <div className="px-5 py-4">
          <Flash tone="danger">{errorText(rules.error)}</Flash>
        </div>
      ) : rules.data === undefined ? (
        <div className="px-5 py-4">
          <Skeleton height={64} radius="medium" />
        </div>
      ) : rules.data.length === 0 ? (
        <p className="m-0 px-5 py-4 text-body-small text-fg-muted">{t('empty')}</p>
      ) : (
        <ul className="m-0 flex list-none flex-col divide-y divide-[var(--borderColor-muted)] p-0">
          {rules.data.map((rule) => (
            <RuleRow
              key={rule.id}
              rule={rule}
              canEdit={canEdit}
              workspaceId={workspaceId}
              onEdit={() => {
                setAdding(false)
                setEditing(rule)
              }}
            />
          ))}
        </ul>
      )}
      {adding ? (
        <RuleForm
          initial={emptyDraft()}
          editing={false}
          busy={create.isPending}
          error={create.error === null ? null : errorText(create.error)}
          onCancel={() => {
            create.reset()
            setAdding(false)
          }}
          onSubmit={(draft) =>
            create.mutate(requestOf(draft), { onSuccess: () => setAdding(false) })
          }
        />
      ) : null}
      {editing === null ? null : (
        <RuleForm
          key={editing.id}
          initial={draftOf(editing)}
          editing
          busy={change.isPending}
          error={change.error === null ? null : errorText(change.error)}
          onCancel={() => {
            change.reset()
            setEditing(null)
          }}
          onSubmit={(draft) => {
            const { metric: _metric, ...body } = requestOf(draft)
            change.mutate({ id: editing.id, body }, { onSuccess: () => setEditing(null) })
          }}
        />
      )}
    </Panel>
  )
}
