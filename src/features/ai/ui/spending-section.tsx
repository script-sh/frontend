'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { type FormEvent, type ReactNode, useState } from 'react'
import { translateKey } from '@/shared/i18n/translate-key'
import { cn } from '@/shared/lib/cn'
import { errorCopyKey } from '@/shared/lib/errors/error-copy'
import { ApiError } from '@/shared/lib/http/api-error'
import { normalizeThrown } from '@/shared/lib/http/normalize-error'
import { queryKeys } from '@/shared/lib/query/query-keys'
import { BrandLogo } from '@/shared/ui/brand-logo'
import { Button } from '@/shared/ui/button'
import { Donut } from '@/shared/ui/chart/donut'
import { Flash } from '@/shared/ui/flash'
import { IconPencil, IconWallet } from '@/shared/ui/icon'
import { Input } from '@/shared/ui/input'
import { Skeleton } from '@/shared/ui/skeleton'
import {
  type Budget,
  type BudgetChange,
  getBudget,
  getPersonLimit,
  getUsage,
  type PersonLimit,
  putBudget,
  putPersonLimit,
  USAGE_DAYS,
  type UsageRow,
} from '../api/budget'
import { modelBrand, prettyModel } from '../model/brands'
import { budgetChange, personLimitChange, usd } from '../model/money'
import { AiSection } from './ai-section'
import { useAiPermissionError } from './use-ai-permission-error'

const COLORS = [
  'var(--chart-cat-1)',
  'var(--chart-cat-2)',
  'var(--chart-cat-3)',
  'var(--chart-cat-4)',
  'var(--chart-cat-5)',
  'var(--chart-cat-6)',
]

const VISIBLE_ROWS = 5

function errorOf(root: ReturnType<typeof useTranslations>, cause: unknown): string | null {
  if (cause === null) return null
  const error = ApiError.is(cause) ? cause : normalizeThrown(cause)
  return error.code === 'ai_budget_needs_cost'
    ? error.message
    : translateKey(root, errorCopyKey(error, 'generic'))
}

function LimitBar({ spent, limit }: { spent: string; limit: string | null }): ReactNode {
  if (limit === null)
    return <div aria-hidden="true" className="h-1.5 rounded-full bg-neutral-muted" />
  const cap = Number(limit)
  const share = cap <= 0 ? 0 : Math.min(1, Number(spent) / cap)
  const tone =
    share >= 1
      ? 'bg-[var(--fgColor-danger)]'
      : share >= 0.8
        ? 'bg-[var(--fgColor-attention)]'
        : 'bg-accent-emphasis'
  return (
    <div aria-hidden="true" className="h-1.5 overflow-hidden rounded-full bg-neutral-muted">
      <div className={cn('h-full rounded-full', tone)} style={{ width: `${share * 100}%` }} />
    </div>
  )
}

function Cell({
  label,
  value,
  spent,
  limit,
  canEdit,
  editing,
  onEdit,
  editor,
  note,
}: {
  label: string
  value: string
  spent: string | null
  limit: string | null
  canEdit: boolean
  editing: boolean
  onEdit(): void
  editor: ReactNode
  note?: ReactNode
}): ReactNode {
  const t = useTranslations('aiSettings.spending')
  const reached = limit !== null && spent !== null && Number(spent) >= Number(limit)
  return (
    <div className="flex min-w-0 flex-col gap-2 p-5">
      <span className="text-body-small text-fg-muted">{label}</span>
      <span className="text-title-large tabular-nums">{value}</span>
      {spent === null ? null : <LimitBar spent={spent} limit={limit} />}
      {editing ? (
        editor
      ) : (
        <div className="flex items-center justify-between gap-2">
          <span className={cn('text-body-small', reached ? 'text-fg-danger' : 'text-fg-muted')}>
            {limit === null ? t('noLimit') : t('of', { amount: usd(limit) })}
          </span>
          {canEdit ? (
            <Button size="small" variant="invisible" onClick={onEdit}>
              <IconPencil size={14} />
              {limit === null ? t('setLimit') : t('edit')}
            </Button>
          ) : null}
        </div>
      )}
      {reached && !editing ? (
        <span className="text-body-small text-fg-danger">{t('reached')}</span>
      ) : null}
      {note}
    </div>
  )
}

function LimitEditor({
  initial,
  pending,
  error,
  onSave,
  onCancel,
}: {
  initial: string | null
  pending: boolean
  error: string | null
  onSave(value: string): void
  onCancel(): void
}): ReactNode {
  const t = useTranslations('aiSettings.spending')
  const [value, setValue] = useState(initial ?? '')
  const submit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault()
    if (!pending) onSave(value)
  }
  return (
    <form onSubmit={submit} className="flex flex-col gap-2">
      <div className="flex items-center gap-2">
        <span className="text-body-medium text-fg-muted">$</span>
        <Input
          aria-label={t('amount')}
          inputMode="decimal"
          value={value}
          autoFocus
          autoComplete="off"
          onChange={(event) => setValue(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Escape') onCancel()
          }}
          className="w-28"
        />
        <Button type="submit" size="small" variant="primary" loading={pending}>
          {t('save')}
        </Button>
        <Button size="small" variant="invisible" onClick={onCancel}>
          {t('cancel')}
        </Button>
      </div>
      {initial === null ? null : (
        <button
          type="button"
          className="w-fit text-body-small text-fg-muted hover:text-fg-default hover:underline"
          onClick={() => onSave('')}
        >
          {t('removeLimit')}
        </button>
      )}
      {error === null ? null : <span className="text-body-small text-fg-danger">{error}</span>}
    </form>
  )
}

function groupUsage(rows: readonly UsageRow[]) {
  const groups = new Map<
    string,
    {
      key: string
      model: string
      platform: boolean
      kind: UsageRow['provider_kind']
      calls: number
      tokens: number
      cost: number
      unknown: number
    }
  >()
  for (const row of rows) {
    if (row.purpose === 'test') continue
    const key = `${row.source}:${row.provider_id ?? ''}:${row.model}`
    const group = groups.get(key) ?? {
      key,
      model: row.model,
      platform: row.source === 'platform',
      kind: row.provider_kind,
      calls: 0,
      tokens: 0,
      cost: 0,
      unknown: 0,
    }
    group.calls += row.calls
    group.tokens += row.input_tokens + row.output_tokens
    group.cost += row.cost_usd === null ? 0 : Number(row.cost_usd)
    group.unknown += row.unknown_cost_calls
    groups.set(key, group)
  }
  return [...groups.values()].sort(
    (left, right) => right.cost - left.cost || right.calls - left.calls,
  )
}

export function SpendingSection({
  workspaceId,
  canEdit,
  perPerson,
}: {
  workspaceId: string
  canEdit: boolean
  perPerson: boolean
}): ReactNode {
  const t = useTranslations('aiSettings.spending')
  const root = useTranslations()
  const queryClient = useQueryClient()
  const refreshAccess = useAiPermissionError()
  const [editing, setEditing] = useState<'daily' | 'monthly' | 'person' | null>(null)
  const [showAll, setShowAll] = useState(false)
  const budget = useQuery({
    queryKey: queryKeys.aiBudget(workspaceId),
    queryFn: () => getBudget(workspaceId),
  })
  const person = useQuery({
    queryKey: queryKeys.aiPersonLimit(workspaceId),
    queryFn: () => getPersonLimit(workspaceId),
    enabled: perPerson,
  })
  const usage = useQuery({
    queryKey: queryKeys.aiUsage(workspaceId),
    queryFn: () => getUsage(workspaceId),
  })
  const saveBudget = useMutation({
    mutationFn: (body: BudgetChange) => putBudget(workspaceId, body),
    onSuccess: async (saved: Budget) => {
      await queryClient.cancelQueries({ queryKey: queryKeys.aiBudget(workspaceId), exact: true })
      queryClient.setQueryData(queryKeys.aiBudget(workspaceId), saved)
      setEditing(null)
    },
    onError: refreshAccess,
    onSettled: () =>
      void queryClient.invalidateQueries({
        queryKey: queryKeys.aiBudget(workspaceId),
        exact: true,
      }),
  })
  const savePerson = useMutation({
    mutationFn: (body: PersonLimit) => putPersonLimit(workspaceId, body),
    onSuccess: (saved) => {
      queryClient.setQueryData(queryKeys.aiPersonLimit(workspaceId), saved)
      setEditing(null)
    },
    onError: refreshAccess,
  })

  const data = budget.data
  const rows = usage.data === undefined ? [] : groupUsage(usage.data.items)
  const paid = rows.filter((row) => !row.platform)
  const totalCost = usage.data?.total_cost_usd ?? '0'
  const totalCalls = rows.reduce((sum, row) => sum + row.calls, 0)
  const shown = showAll ? rows : rows.slice(0, VISIBLE_ROWS)
  const parts = paid
    .filter((row) => row.cost > 0)
    .slice(0, COLORS.length)
    .map((row, index) => ({
      key: row.key,
      label: prettyModel(row.model),
      value: row.cost,
      color: COLORS[index] ?? 'var(--chart-neutral)',
    }))

  const setBudget = (period: 'daily' | 'monthly', raw: string): void => {
    if (data === undefined) return
    const next =
      period === 'daily'
        ? budgetChange(data.monthly_usd ?? '', raw)
        : budgetChange(raw, data.daily_usd ?? '')
    if (next !== null) saveBudget.mutate(next)
  }
  const setPerson = (raw: string): void => {
    const next = personLimitChange(
      raw.trim() === '' ? { on: false, amount: '' } : { on: true, amount: raw },
    )
    if (next !== null) savePerson.mutate(next)
  }
  const personDaily =
    person.data === undefined || Number(person.data.daily_usd) === 0 ? null : person.data.daily_usd

  return (
    <AiSection
      id="spending"
      icon={<IconWallet size={20} />}
      title={t('title')}
      caption={t('caption', { days: USAGE_DAYS })}
      help={t('help')}
      helpLabel={t('helpLabel')}
    >
      {budget.isError || usage.isError ? (
        <Flash tone="danger">
          <span>{t('loadError')}</span>
          <Button
            size="small"
            onClick={() => {
              void budget.refetch()
              void usage.refetch()
            }}
          >
            {t('retry')}
          </Button>
        </Flash>
      ) : null}
      {data === undefined ? (
        budget.isError ? null : (
          <Skeleton height={140} radius="medium" />
        )
      ) : (
        <div
          className={cn(
            'grid divide-y divide-[var(--borderColor-muted)] overflow-hidden rounded-large border border-border-default bg-default md:divide-x md:divide-y-0',
            perPerson ? 'md:grid-cols-3' : 'md:grid-cols-2',
          )}
        >
          <Cell
            label={t('today')}
            value={usd(data.spent_today_usd)}
            spent={data.spent_today_usd}
            limit={data.daily_usd}
            canEdit={canEdit}
            editing={editing === 'daily'}
            onEdit={() => {
              saveBudget.reset()
              setEditing('daily')
            }}
            editor={
              <LimitEditor
                initial={data.daily_usd}
                pending={saveBudget.isPending}
                error={errorOf(root, saveBudget.error)}
                onSave={(value) => setBudget('daily', value)}
                onCancel={() => setEditing(null)}
              />
            }
          />
          <Cell
            label={t('month')}
            value={usd(data.spent_month_usd)}
            spent={data.spent_month_usd}
            limit={data.monthly_usd}
            canEdit={canEdit}
            editing={editing === 'monthly'}
            onEdit={() => {
              saveBudget.reset()
              setEditing('monthly')
            }}
            editor={
              <LimitEditor
                initial={data.monthly_usd}
                pending={saveBudget.isPending}
                error={errorOf(root, saveBudget.error)}
                onSave={(value) => setBudget('monthly', value)}
                onCancel={() => setEditing(null)}
              />
            }
            note={
              Number(data.held_usd) > 0 ? (
                <span className="text-body-small text-fg-muted">
                  {t('held', { amount: usd(data.held_usd) })}
                </span>
              ) : null
            }
          />
          {perPerson ? (
            <Cell
              label={t('person')}
              value={personDaily === null ? t('noLimit') : usd(personDaily)}
              spent={null}
              limit={personDaily}
              canEdit={canEdit && person.data !== undefined}
              editing={editing === 'person'}
              onEdit={() => {
                savePerson.reset()
                setEditing('person')
              }}
              editor={
                <LimitEditor
                  initial={personDaily}
                  pending={savePerson.isPending}
                  error={errorOf(root, savePerson.error)}
                  onSave={setPerson}
                  onCancel={() => setEditing(null)}
                />
              }
              note={<span className="text-body-small text-fg-muted">{t('personNote')}</span>}
            />
          ) : null}
        </div>
      )}

      {usage.data === undefined ? null : rows.length === 0 ? (
        <p className="m-0 rounded-large border border-border-default border-dashed px-4 py-8 text-center text-body-small text-fg-muted">
          {t('noUsage')}
        </p>
      ) : (
        <div className="flex flex-col gap-4 rounded-large border border-border-default bg-default p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-body-medium text-weight-medium">
              {t('last', { days: USAGE_DAYS })}
            </span>
            <span className="text-body-small text-fg-muted tabular-nums">
              {usd(totalCost)} · {t('requests', { count: totalCalls })}
            </span>
          </div>
          <div className="grid items-center gap-6 md:grid-cols-[auto_minmax(0,1fr)]">
            {parts.length === 0 ? null : (
              <Donut title={t('share')} parts={parts} center={usd(totalCost)} />
            )}
            <ul className="m-0 flex list-none flex-col divide-y divide-[var(--borderColor-muted)] p-0">
              {shown.map((row) => (
                <li key={row.key} className="flex items-center gap-3 py-2.5">
                  <BrandLogo
                    brand={row.platform ? 'scriptsh' : modelBrand(row.model, row.kind)}
                    fallback={row.model}
                    size="small"
                  />
                  <span className="min-w-0 flex-1 truncate text-body-medium">
                    {row.platform ? t('platform') : prettyModel(row.model)}
                  </span>
                  <span className="hidden shrink-0 text-body-small text-fg-muted tabular-nums sm:block">
                    {t('requests', { count: row.calls })}
                  </span>
                  <span className="w-20 shrink-0 text-right text-body-medium tabular-nums">
                    {row.platform ? t('included') : usd(row.cost.toFixed(6))}
                  </span>
                </li>
              ))}
            </ul>
          </div>
          {rows.length > VISIBLE_ROWS ? (
            <Button size="small" variant="invisible" onClick={() => setShowAll((open) => !open)}>
              {showAll ? t('showLess') : t('showAll', { count: rows.length })}
            </Button>
          ) : null}
        </div>
      )}
    </AiSection>
  )
}
