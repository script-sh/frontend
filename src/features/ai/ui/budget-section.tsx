'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { type FormEvent, type ReactNode, useState } from 'react'
import { translateKey } from '@/shared/i18n/translate-key'
import { errorCopyKey } from '@/shared/lib/errors/error-copy'
import { ApiError } from '@/shared/lib/http/api-error'
import { normalizeThrown } from '@/shared/lib/http/normalize-error'
import { queryKeys } from '@/shared/lib/query/query-keys'
import { Button } from '@/shared/ui/button'
import { Field } from '@/shared/ui/field'
import { Flash } from '@/shared/ui/flash'
import { Input } from '@/shared/ui/input'
import {
  type Budget,
  type BudgetChange,
  getBudget,
  getUsage,
  putBudget,
  USAGE_DAYS,
  type UsageRow,
} from '../api/budget'
import { audioMinutes, budgetChange, usd } from '../model/money'

const SECTION =
  'flex flex-col gap-4 rounded-large border border-border-default bg-default p-5 shadow-[var(--shadow-resting-medium)] sm:p-6'

function BudgetForm({
  workspaceId,
  budget,
  onSaved,
}: {
  workspaceId: string
  budget: Budget
  onSaved: () => void
}): ReactNode {
  const t = useTranslations('ai.budget')
  const root = useTranslations()
  const [monthly, setMonthly] = useState(budget.monthly_usd ?? '')
  const [daily, setDaily] = useState(budget.daily_usd ?? '')
  const save = useMutation({
    mutationFn: (body: BudgetChange) => putBudget(workspaceId, body),
    onSuccess: onSaved,
  })
  const change = budgetChange(monthly, daily)
  const submit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault()
    if (change !== null) save.mutate(change)
  }
  const error =
    save.error === null ? null : ApiError.is(save.error) ? save.error : normalizeThrown(save.error)

  return (
    <form onSubmit={submit} className="flex flex-col gap-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <Field
          label={t('monthly')}
          description={t('spent', { amount: usd(budget.spent_month_usd) })}
        >
          <Input
            inputMode="decimal"
            value={monthly}
            autoComplete="off"
            onChange={(event) => setMonthly(event.target.value)}
          />
        </Field>
        <Field label={t('daily')} description={t('spent', { amount: usd(budget.spent_today_usd) })}>
          <Input
            inputMode="decimal"
            value={daily}
            autoComplete="off"
            onChange={(event) => setDaily(event.target.value)}
          />
        </Field>
      </div>
      {Number(budget.held_usd) > 0 ? (
        <p className="m-0 text-body-small text-fg-muted">
          {t('held', { amount: usd(budget.held_usd) })}
        </p>
      ) : null}
      {error === null ? null : (
        <Flash tone="danger">
          {error.code === 'ai_budget_needs_cost'
            ? t('needsCost')
            : translateKey(root, errorCopyKey(error, 'generic'))}
        </Flash>
      )}
      <div>
        <Button type="submit" loading={save.isPending} disabled={change === null}>
          {t('save')}
        </Button>
      </div>
    </form>
  )
}

function UsageTable({ rows }: { rows: readonly UsageRow[] }): ReactNode {
  const t = useTranslations('ai.budget')
  return (
    <table className="w-full border-collapse text-body-small">
      <thead>
        <tr className="text-left text-fg-muted">
          <th className="py-1.5 pr-3 font-normal">{t('columns.purpose')}</th>
          <th className="py-1.5 pr-3 font-normal">{t('columns.model')}</th>
          <th className="py-1.5 pr-3 text-right font-normal">{t('columns.calls')}</th>
          <th className="py-1.5 text-right font-normal">{t('columns.cost')}</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr
            key={`${row.purpose}:${row.source}:${row.provider_id ?? ''}:${row.model}`}
            className="border-border-muted border-t"
          >
            <td className="py-1.5 pr-3">{t(`purposes.${row.purpose}`)}</td>
            <td className="py-1.5 pr-3">
              <code className="font-mono">{row.model}</code>
              {row.source === 'platform' ? (
                <span className="text-fg-muted"> · {t('platform')}</span>
              ) : null}
            </td>
            <td className="py-1.5 pr-3 text-right">
              {row.calls}
              {row.audio_seconds > 0 ? (
                <span className="block text-fg-muted">
                  {t('audioMinutes', { minutes: audioMinutes(row.audio_seconds) })}
                </span>
              ) : null}
            </td>
            <td className="py-1.5 text-right">
              {usd(row.cost_usd)}
              {row.unknown_cost_calls > 0 ? (
                <span className="block text-fg-muted">
                  {t('unknownCost', { count: row.unknown_cost_calls })}
                </span>
              ) : null}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

export function BudgetSection({ workspaceId }: { workspaceId: string }): ReactNode {
  const t = useTranslations('ai.budget')
  const queryClient = useQueryClient()
  const budget = useQuery({
    queryKey: queryKeys.aiBudget(workspaceId),
    queryFn: () => getBudget(workspaceId),
  })
  const usage = useQuery({
    queryKey: queryKeys.aiUsage(workspaceId),
    queryFn: () => getUsage(workspaceId),
  })
  const refresh = (): void => {
    void queryClient.invalidateQueries({ queryKey: queryKeys.aiBudget(workspaceId) })
  }

  return (
    <section className={SECTION}>
      <div className="flex flex-col gap-1">
        <h2 className="m-0 text-title-small">{t('section')}</h2>
        <p className="m-0 text-body-small text-fg-muted">{t('intro')}</p>
      </div>
      {budget.data === undefined ? null : (
        <BudgetForm
          key={`${budget.data.monthly_usd}:${budget.data.daily_usd}`}
          workspaceId={workspaceId}
          budget={budget.data}
          onSaved={refresh}
        />
      )}
      <div className="flex flex-col gap-2">
        <h3 className="m-0 text-body-medium text-weight-medium">
          {t('usageTitle', { days: USAGE_DAYS })}
        </h3>
        {usage.data === undefined || usage.data.items.length === 0 ? (
          <p className="m-0 text-body-small text-fg-subtle">{t('noUsage')}</p>
        ) : (
          <>
            <UsageTable rows={usage.data.items} />
            <p className="m-0 text-right text-body-small text-weight-medium">
              {t('total', { amount: usd(usage.data.total_cost_usd) })}
            </p>
          </>
        )}
      </div>
    </section>
  )
}
