'use client'

import { useLocale, useTranslations } from 'next-intl'
import { type FormEvent, type ReactNode, useState } from 'react'
import { routes } from '@/shared/config/routes'
import { translateKey } from '@/shared/i18n/translate-key'
import { formatRelative } from '@/shared/lib/format/date'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { ConfirmDialog } from '@/shared/ui/confirm-dialog'
import { Flash } from '@/shared/ui/flash'
import { Link } from '@/shared/ui/link'
import { Skeleton } from '@/shared/ui/skeleton'
import type { Operator, OperatorState } from '../api/operators'
import { fieldErrors, operatorErrorKey } from '../model/error-key'
import {
  boundsSummary,
  createRequest,
  emptyForm,
  lastUsed,
  limitsValid,
  type OperatorForm,
} from '../model/operator-form'
import {
  asApiError,
  useCapabilities,
  useCreateOperator,
  useFreeze,
  useOperators,
  usePlaybookChoices,
} from '../model/use-operators'
import { KeyPanel } from './key-panel'
import { OperatorFields } from './operator-fields'

const SECTION =
  'flex flex-col gap-4 rounded-large border border-border-default bg-default p-5 shadow-[var(--shadow-resting-medium)] sm:p-6'

const STATE_TONE: Record<OperatorState, 'success' | 'attention' | 'neutral'> = {
  active: 'success',
  paused: 'attention',
  revoked: 'neutral',
}

function FreezeSection({
  workspaceId,
  frozen,
}: {
  workspaceId: string
  frozen: boolean
}): ReactNode {
  const t = useTranslations('operators.freeze')
  const root = useTranslations()
  const freeze = useFreeze(workspaceId)
  const [confirming, setConfirming] = useState(false)
  const error = asApiError(freeze.error)

  return (
    <section className={SECTION}>
      {frozen ? (
        <Flash tone="danger" title={t('frozenTitle')}>
          {t('frozenBody')}
        </Flash>
      ) : null}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h2 className="m-0 text-title-small">{t('title')}</h2>
          <p className="m-0 text-body-small text-fg-muted">{t('intro')}</p>
        </div>
        {frozen ? (
          <Button loading={freeze.isPending} onClick={() => freeze.mutate(false)}>
            {t('unfreeze')}
          </Button>
        ) : (
          <Button variant="danger" loading={freeze.isPending} onClick={() => setConfirming(true)}>
            {t('freeze')}
          </Button>
        )}
      </div>
      {error === null ? null : (
        <Flash tone="danger">{translateKey(root, operatorErrorKey(error))}</Flash>
      )}
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title={t('confirmTitle')}
        description={t('confirmBody')}
        confirmLabel={t('freeze')}
        cancelLabel={root('common.cancel')}
        onConfirm={() => {
          setConfirming(false)
          freeze.mutate(true)
        }}
      />
    </section>
  )
}

function OperatorRow({
  workspaceId,
  operator,
}: {
  workspaceId: string
  operator: Operator
}): ReactNode {
  const t = useTranslations('operators')
  const locale = useLocale()
  const summary = boundsSummary(operator)
  const used = lastUsed(operator)
  const revoked = operator.state === 'revoked'

  return (
    <li className={revoked ? 'px-4 py-3 opacity-60' : 'px-4 py-3'}>
      <div className="flex flex-wrap items-center gap-2">
        <Link
          href={routes.operator(workspaceId, operator.id)}
          className="text-body-medium text-weight-medium"
        >
          {operator.name}
        </Link>
        <Badge tone={STATE_TONE[operator.state]}>{t(`states.${operator.state}`)}</Badge>
        <Badge tone="accent">{t(`form.risks.${operator.risk_ceiling}`)}</Badge>
      </div>
      <div className="mt-1 text-body-small text-fg-muted">
        {summary.machines === null ? (
          t('row.allMachines')
        ) : (
          <code className="font-mono">{summary.machines}</code>
        )}
        {' · '}
        {summary.playbooks === null
          ? t('row.allPlaybooks')
          : t('row.playbooks', { count: summary.playbooks })}
        {' · '}
        {summary.capabilities === null
          ? t('row.allCapabilities')
          : t('row.capabilities', { count: summary.capabilities })}
        {' · '}
        {used === null
          ? t('row.neverUsed')
          : t('row.lastUsed', { time: formatRelative(used, locale) })}
      </div>
    </li>
  )
}

function NewOperator({ workspaceId }: { workspaceId: string }): ReactNode {
  const t = useTranslations('operators')
  const root = useTranslations()
  const create = useCreateOperator(workspaceId)
  const capabilities = useCapabilities()
  const playbooks = usePlaybookChoices(workspaceId)
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState<OperatorForm>(emptyForm)
  const error = asApiError(create.error)
  const errors = fieldErrors(error)
  const general =
    error !== null && Object.keys(errors).length === 0
      ? translateKey(root, operatorErrorKey(error))
      : null

  if (create.data !== undefined) {
    return (
      <KeyPanel
        name={create.data.operator.name}
        secret={create.data.secret}
        onDone={() => {
          create.reset()
          setForm(emptyForm())
          setOpen(false)
        }}
      />
    )
  }

  if (!open) {
    return (
      <div>
        <Button variant="primary" onClick={() => setOpen(true)}>
          {t('create')}
        </Button>
      </div>
    )
  }

  const submit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault()
    if (form.name.trim() === '' || !limitsValid(form.limits)) return
    create.mutate(createRequest(form))
  }

  return (
    <form
      onSubmit={submit}
      className="flex flex-col gap-4 rounded-large border border-border-default p-4"
    >
      <h3 className="m-0 text-title-small">{t('create')}</h3>
      <OperatorFields
        form={form}
        onChange={setForm}
        current={null}
        capabilities={capabilities.data}
        playbooks={playbooks.data?.items}
        errors={errors}
      />
      {general === null ? null : <Flash tone="danger">{general}</Flash>}
      <div className="flex gap-2">
        <Button
          type="submit"
          variant="primary"
          loading={create.isPending}
          disabled={form.name.trim() === '' || !limitsValid(form.limits)}
        >
          {t('createSubmit')}
        </Button>
        <Button
          onClick={() => {
            create.reset()
            setOpen(false)
          }}
        >
          {root('common.cancel')}
        </Button>
      </div>
    </form>
  )
}

export function OperatorsTab({ workspaceId }: { workspaceId: string }): ReactNode {
  const t = useTranslations('operators')
  const root = useTranslations()
  const operators = useOperators(workspaceId)
  const error = asApiError(operators.error)

  if (operators.data === undefined) {
    if (error !== null) {
      return (
        <Flash tone="danger">
          <div className="flex flex-col items-start gap-3">
            <span>{translateKey(root, operatorErrorKey(error))}</span>
            <Button onClick={() => void operators.refetch()}>{root('errors.tryAgain')}</Button>
          </div>
        </Flash>
      )
    }
    return <Skeleton height={160} radius="medium" />
  }

  const ordered = [...operators.data.items].sort(
    (left, right) => Number(left.state === 'revoked') - Number(right.state === 'revoked'),
  )

  return (
    <div className="flex flex-col gap-6">
      <FreezeSection workspaceId={workspaceId} frozen={operators.data.frozen} />
      <section className={SECTION}>
        <div className="flex flex-col gap-1">
          <h2 className="m-0 text-title-small">{t('title')}</h2>
          <p className="m-0 text-body-small text-fg-muted">{t('intro')}</p>
        </div>
        <NewOperator workspaceId={workspaceId} />
        {ordered.length === 0 ? (
          <p className="m-0 text-body-small text-fg-subtle">{t('empty')}</p>
        ) : (
          <ul className="m-0 flex list-none flex-col divide-y divide-[var(--borderColor-muted)] rounded-medium border border-border-default p-0">
            {ordered.map((operator) => (
              <OperatorRow key={operator.id} workspaceId={workspaceId} operator={operator} />
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
