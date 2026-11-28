'use client'

import { useLocale, useTranslations } from 'next-intl'
import { type FormEvent, type ReactNode, useState } from 'react'
import { useAssistantSwitch } from '@/features/assistant'
import { routes } from '@/shared/config/routes'
import { useRouter } from '@/shared/i18n/navigation'
import { translateKey } from '@/shared/i18n/translate-key'
import { formatRelative } from '@/shared/lib/format/date'
import type { ApiError } from '@/shared/lib/http/api-error'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { ConfirmDialog } from '@/shared/ui/confirm-dialog'
import { Flash } from '@/shared/ui/flash'
import { IconChevronLeft } from '@/shared/ui/icon'
import { Link } from '@/shared/ui/link'
import { Skeleton } from '@/shared/ui/skeleton'
import { type ChatRefusals, EVENTS_PAGE, type Operator } from '../api/operators'
import { fieldErrors, operatorErrorKey, refetches } from '../model/error-key'
import {
  formOf,
  limitsValid,
  liveKeys,
  MAX_LIVE_KEYS,
  type OperatorForm,
  patchRequest,
} from '../model/operator-form'
import {
  asApiError,
  useCapabilities,
  useNewKey,
  useOperatorActions,
  useOperatorEvents,
  useOperators,
  usePlaybookChoices,
} from '../model/use-operators'
import { KeyPanel } from './key-panel'
import { OperatorFields } from './operator-fields'

const SECTION =
  'flex flex-col gap-4 rounded-large border border-border-default bg-default p-5 shadow-[var(--shadow-resting-medium)] sm:p-6'

function useErrorText(): (error: ApiError | null) => string | null {
  const root = useTranslations()
  return (error) => (error === null ? null : translateKey(root, operatorErrorKey(error)))
}

function Bounds({ workspaceId, operator }: { workspaceId: string; operator: Operator }): ReactNode {
  const t = useTranslations('operators.page')
  const text = useErrorText()
  const actions = useOperatorActions(workspaceId, operator.id)
  const capabilities = useCapabilities()
  const playbooks = usePlaybookChoices(workspaceId)
  const [form, setForm] = useState<OperatorForm>(() => formOf(operator))
  const assistant = operator.kind === 'assistant'
  const nameMissing = !assistant && form.name.trim() === ''
  const error = asApiError(actions.save.error)
  const errors = fieldErrors(error)
  const general = error !== null && Object.keys(errors).length === 0 ? text(error) : null
  const submit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault()
    if (nameMissing || !limitsValid(form.limits)) return
    actions.save.mutate(patchRequest(form, operator.kind))
  }

  return (
    <form onSubmit={submit} className={SECTION}>
      <h2 className="m-0 text-title-small">{t('bounds')}</h2>
      <OperatorFields
        form={form}
        onChange={setForm}
        current={operator.risk_ceiling}
        capabilities={capabilities.data}
        playbooks={playbooks.data?.items}
        errors={errors}
        kind={operator.kind}
      />
      {general === null ? null : <Flash tone="danger">{general}</Flash>}
      {actions.save.isSuccess ? <Flash tone="success">{t('saved')}</Flash> : null}
      <div>
        <Button
          type="submit"
          variant="primary"
          loading={actions.save.isPending}
          disabled={nameMissing || !limitsValid(form.limits)}
        >
          {t('save')}
        </Button>
      </div>
    </form>
  )
}

function Controls({
  workspaceId,
  operator,
}: {
  workspaceId: string
  operator: Operator
}): ReactNode {
  const t = useTranslations('operators.page')
  const root = useTranslations()
  const text = useErrorText()
  const router = useRouter()
  const actions = useOperatorActions(workspaceId, operator.id)
  const turnOff = useAssistantSwitch(workspaceId)
  const assistant = operator.kind === 'assistant'
  const [confirming, setConfirming] = useState(false)
  const error =
    asApiError(actions.pause.error) ??
    asApiError(actions.resume.error) ??
    asApiError(actions.revoke.error) ??
    asApiError(turnOff.error)
  const removing = assistant ? turnOff.isPending : actions.revoke.isPending

  return (
    <section className={SECTION}>
      <h2 className="m-0 text-title-small">{t('control')}</h2>
      <div className="flex flex-wrap gap-2">
        {operator.state === 'active' ? (
          <Button loading={actions.pause.isPending} onClick={() => actions.pause.mutate()}>
            {t('pause')}
          </Button>
        ) : (
          <Button loading={actions.resume.isPending} onClick={() => actions.resume.mutate()}>
            {t('resume')}
          </Button>
        )}
        <Button variant="danger" loading={removing} onClick={() => setConfirming(true)}>
          {assistant ? t('turnOff') : t('revoke')}
        </Button>
      </div>
      {error === null ? null : (
        <Flash tone={refetches(error) ? 'warning' : 'danger'}>{text(error)}</Flash>
      )}
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title={assistant ? t('turnOffTitle') : t('revokeTitle', { name: operator.name })}
        description={assistant ? t('turnOffBody') : t('revokeBody')}
        confirmLabel={assistant ? t('turnOff') : t('revoke')}
        cancelLabel={root('common.cancel')}
        onConfirm={() => {
          setConfirming(false)
          if (!assistant) {
            actions.revoke.mutate()
            return
          }
          turnOff.mutate(false, {
            onSuccess: () => router.push(routes.workspace(workspaceId, { tab: 'operators' })),
          })
        }}
      />
    </section>
  )
}

function Keys({ workspaceId, operator }: { workspaceId: string; operator: Operator }): ReactNode {
  const t = useTranslations('operators.page')
  const locale = useLocale()
  const text = useErrorText()
  const actions = useOperatorActions(workspaceId, operator.id)
  const newKey = useNewKey(workspaceId, operator.id)
  const revoked = operator.state === 'revoked'
  const error = asApiError(newKey.error) ?? asApiError(actions.revokeKey.error)

  return (
    <section className={SECTION}>
      <h2 className="m-0 text-title-small">{t('keys')}</h2>
      {newKey.data === undefined ? null : (
        <KeyPanel name={operator.name} secret={newKey.data.secret} onDone={() => newKey.reset()} />
      )}
      <ul className="m-0 flex list-none flex-col divide-y divide-[var(--borderColor-muted)] rounded-medium border border-border-default p-0">
        {operator.keys.map((key) => (
          <li key={key.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
            <code className="font-mono text-body-medium">{key.prefix}…</code>
            {key.revoked_at === null ? null : <Badge>{t('keyRevoked')}</Badge>}
            <span className="flex-1 text-body-small text-fg-muted">
              {t('keyCreated', { time: formatRelative(key.created_at, locale) })}
              {' · '}
              {key.last_used_at === null
                ? t('keyNeverUsed')
                : t('keyLastUsed', { time: formatRelative(key.last_used_at, locale) })}
            </span>
            {key.revoked_at !== null || revoked ? null : (
              <Button
                size="small"
                variant="danger"
                loading={actions.revokeKey.isPending && actions.revokeKey.variables === key.id}
                onClick={() => actions.revokeKey.mutate(key.id)}
              >
                {t('revokeKey')}
              </Button>
            )}
          </li>
        ))}
      </ul>
      {error === null ? null : <Flash tone="danger">{text(error)}</Flash>}
      {revoked || liveKeys(operator) >= MAX_LIVE_KEYS ? null : (
        <div>
          <Button loading={newKey.isPending} onClick={() => newKey.mutate()}>
            {t('newKey')}
          </Button>
        </div>
      )}
    </section>
  )
}

const SHORT_ID = 8

function UnseenIds({ chats }: { chats: readonly ChatRefusals[] }): ReactNode {
  const t = useTranslations('operators.page.unseen')
  return (
    <div className="flex flex-col gap-2 rounded-large border border-[var(--borderColor-attention-muted)] bg-attention-muted px-4 py-3">
      <p className="m-0 text-body-medium text-weight-medium">{t('title')}</p>
      <p className="m-0 text-body-small text-fg-muted">{t('intro')}</p>
      <ul className="m-0 flex list-none flex-col gap-0.5 p-0 text-body-small">
        {chats.map((chat) => (
          <li key={chat.session_id}>
            {t('chat', { id: chat.session_id.slice(-SHORT_ID) })} ·{' '}
            {t('count', { count: chat.id_not_seen })}
          </li>
        ))}
      </ul>
    </div>
  )
}

function Audit({ operatorId }: { operatorId: string }): ReactNode {
  const t = useTranslations('operators.page')
  const locale = useLocale()
  const [page, setPage] = useState(1)
  const events = useOperatorEvents(operatorId, page)
  const pages =
    events.data === undefined ? 1 : Math.max(1, Math.ceil(events.data.total / EVENTS_PAGE))
  const unseen = new Map(
    (events.data?.chats ?? []).map((chat) => [chat.session_id, chat.id_not_seen]),
  )

  return (
    <section className={SECTION}>
      <h2 className="m-0 text-title-small">{t('audit')}</h2>
      {events.data === undefined || events.data.chats.length === 0 ? null : (
        <UnseenIds chats={events.data.chats} />
      )}
      {events.data === undefined ? (
        <Skeleton height={96} radius="medium" />
      ) : events.data.items.length === 0 ? (
        <p className="m-0 text-body-small text-fg-subtle">{t('auditEmpty')}</p>
      ) : (
        <table className="w-full border-collapse text-body-small">
          <thead>
            <tr className="text-left text-fg-muted">
              <th className="py-1.5 font-normal">{t('when')}</th>
              <th className="py-1.5 font-normal">{t('capability')}</th>
              <th className="py-1.5 font-normal">{t('outcome')}</th>
              <th className="py-1.5 text-right font-normal">{t('duration')}</th>
            </tr>
          </thead>
          <tbody>
            {events.data.items.map((event) => (
              <tr key={event.id} className="border-t border-border-muted">
                <td className="py-1.5">{formatRelative(event.created_at, locale)}</td>
                <td className="py-1.5">
                  <span className="font-mono">{event.capability}</span>
                  {event.session_id === null ? null : (
                    <span className="ml-2 inline-flex gap-1">
                      <Badge>{t('inChat')}</Badge>
                      {(unseen.get(event.session_id) ?? 0) > 0 ? (
                        <Badge tone="attention">
                          {t('idNotSeen', { count: unseen.get(event.session_id) ?? 0 })}
                        </Badge>
                      ) : null}
                    </span>
                  )}
                </td>
                <td className="py-1.5">
                  <Badge
                    tone={
                      event.outcome === 'ok'
                        ? 'success'
                        : event.outcome === 'refused'
                          ? 'attention'
                          : 'danger'
                    }
                  >
                    {t(`outcomes.${event.outcome}`)}
                  </Badge>
                  {event.code === null || event.outcome === 'ok' ? null : (
                    <code className="ml-2 font-mono text-fg-muted">{event.code}</code>
                  )}
                </td>
                <td className="py-1.5 text-right tabular-nums">{event.duration_ms} ms</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {pages > 1 ? (
        <div className="flex items-center gap-2">
          <Button size="small" disabled={page <= 1} onClick={() => setPage(page - 1)}>
            {t('newer')}
          </Button>
          <span className="text-body-small text-fg-muted">{t('pageOf', { page, pages })}</span>
          <Button size="small" disabled={page >= pages} onClick={() => setPage(page + 1)}>
            {t('older')}
          </Button>
        </div>
      ) : null}
    </section>
  )
}

export function OperatorPage({
  workspaceId,
  operatorId,
}: {
  workspaceId: string
  operatorId: string
}): ReactNode {
  const t = useTranslations('operators')
  const root = useTranslations()
  const text = useErrorText()
  const operators = useOperators(workspaceId)
  const error = asApiError(operators.error)
  const back = (
    <Link
      href={routes.workspace(workspaceId, { tab: 'operators' })}
      className="inline-flex items-center gap-1 text-body-medium"
    >
      <IconChevronLeft />
      {t('page.back')}
    </Link>
  )

  if (operators.data === undefined) {
    if (error !== null) {
      return (
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
          {back}
          <Flash tone="danger">
            <div className="flex flex-col items-start gap-3">
              <span>{text(error)}</span>
              <Button onClick={() => void operators.refetch()}>{root('errors.tryAgain')}</Button>
            </div>
          </Flash>
        </div>
      )
    }
    return (
      <div className="mx-auto w-full max-w-3xl">
        <Skeleton height={240} radius="medium" />
      </div>
    )
  }

  const operator = operators.data.items.find((item) => item.id === operatorId)
  if (operator === undefined) {
    return (
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
        {back}
        <p className="m-0 text-body-medium text-fg-muted">{t('page.notFound')}</p>
      </div>
    )
  }

  const revoked = operator.state === 'revoked'

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      {back}
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="m-0 text-title-page">
          {operator.kind === 'assistant' ? t('assistantName') : operator.name}
        </h1>
        <Badge
          tone={
            operator.state === 'active'
              ? 'success'
              : operator.state === 'paused'
                ? 'attention'
                : 'neutral'
          }
        >
          {t(`states.${operator.state}`)}
        </Badge>
      </div>
      {operators.data.frozen ? <Flash tone="danger">{t('freeze.frozenBody')}</Flash> : null}
      {revoked ? (
        <Flash tone="info">{t('page.revokedNote')}</Flash>
      ) : (
        <>
          <Controls workspaceId={workspaceId} operator={operator} />
          <Bounds key={operator.id} workspaceId={workspaceId} operator={operator} />
        </>
      )}
      {operator.kind === 'assistant' ? null : (
        <Keys workspaceId={workspaceId} operator={operator} />
      )}
      <Audit operatorId={operator.id} />
    </div>
  )
}
