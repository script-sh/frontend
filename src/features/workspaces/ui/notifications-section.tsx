'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useLocale, useTranslations } from 'next-intl'
import { type FormEvent, type ReactNode, useState } from 'react'
import { translateKey } from '@/shared/i18n/translate-key'
import { formatRelative } from '@/shared/lib/format/date'
import { ApiError } from '@/shared/lib/http/api-error'
import { normalizeThrown } from '@/shared/lib/http/normalize-error'
import { queryKeys } from '@/shared/lib/query/query-keys'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { Field } from '@/shared/ui/field'
import { Flash } from '@/shared/ui/flash'
import { IconCheck, IconCopy, IconTrash } from '@/shared/ui/icon'
import { Input } from '@/shared/ui/input'
import { Select } from '@/shared/ui/select'
import {
  type ChannelKind,
  type Delivery,
  deleteChannel,
  getChannels,
  getDeliveries,
  NOTIFICATION_EVENTS,
  type NotificationEvent,
  postChannel,
  postChannelTest,
} from '../api/notifications'
import { channelRequest } from '../model/channel-request'
import { workspaceErrorKey } from '../model/error-message'

const SECTION =
  'flex flex-col gap-4 rounded-large border border-border-default bg-default p-5 shadow-[var(--shadow-resting-medium)] sm:p-6'

const STATUS_TONE = { pending: 'neutral', delivered: 'success', failed: 'attention' } as const

function asApiError(cause: unknown): ApiError | null {
  if (cause === null) return null
  return ApiError.is(cause) ? cause : normalizeThrown(cause)
}

function SecretReveal({ secret, onDone }: { secret: string; onDone(): void }): ReactNode {
  const t = useTranslations('workspaces.notifications')
  const [copied, setCopied] = useState(false)
  const copy = (): void => {
    const clipboard: Clipboard | undefined = navigator.clipboard
    if (clipboard === undefined) return
    void clipboard.writeText(secret).then(() => setCopied(true))
  }
  return (
    <div
      aria-live="polite"
      className="flex flex-col gap-3 rounded-large border border-[var(--borderColor-success-muted)] bg-success-muted p-4"
    >
      <div className="flex flex-col gap-1">
        <span className="text-body-medium text-weight-medium">{t('secretTitle')}</span>
        <span className="text-body-small text-fg-muted">{t('secretBody')}</span>
      </div>
      <div
        className="flex items-center gap-3 rounded-medium border py-2 pr-2 pl-3 font-mono text-[13px]"
        style={{
          backgroundColor: 'var(--terminal-bgColor)',
          borderColor: 'var(--terminal-borderColor)',
          color: 'var(--terminal-fgColor)',
        }}
      >
        <code className="min-w-0 flex-1 overflow-x-auto whitespace-nowrap">{secret}</code>
        <Button size="small" onClick={copy} leadingIcon={copied ? <IconCheck /> : <IconCopy />}>
          {copied ? t('copied') : t('copy')}
        </Button>
      </div>
      <code className="text-body-small text-fg-muted">{t('signatureHint')}</code>
      <div>
        <Button size="small" onClick={onDone}>
          {t('done')}
        </Button>
      </div>
    </div>
  )
}

function DeliveryRow({ delivery }: { delivery: Delivery }): ReactNode {
  const t = useTranslations('workspaces.notifications')
  const locale = useLocale()
  const detail =
    delivery.status === 'pending' && delivery.next_attempt_at !== null && delivery.attempts > 0
      ? t('retry', { time: formatRelative(delivery.next_attempt_at, locale) })
      : delivery.last_error
  return (
    <li className="flex flex-wrap items-baseline gap-x-3 gap-y-1 px-4 py-2.5 text-body-small">
      <Badge tone={STATUS_TONE[delivery.status]}>{t(`status.${delivery.status}`)}</Badge>
      <span className="text-weight-medium">{delivery.event}</span>
      <span className="min-w-0 flex-1 truncate text-fg-muted">
        {[delivery.target, detail, t('attempts', { count: delivery.attempts })]
          .filter((part): part is string => part !== null && part !== '')
          .join(' · ')}
      </span>
      <time dateTime={delivery.created_at} className="shrink-0 text-fg-subtle">
        {formatRelative(delivery.created_at, locale)}
      </time>
    </li>
  )
}

export function NotificationsSection({ workspaceId }: { workspaceId: string }): ReactNode {
  const t = useTranslations('workspaces.notifications')
  const root = useTranslations()
  const queryClient = useQueryClient()
  const channels = useQuery({
    queryKey: queryKeys.workspaceChannels(workspaceId),
    queryFn: () => getChannels(workspaceId),
  })
  const deliveries = useQuery({
    queryKey: queryKeys.workspaceDeliveries(workspaceId),
    queryFn: () => getDeliveries(workspaceId),
    refetchInterval: 15_000,
  })
  const refresh = (): void => {
    void queryClient.invalidateQueries({ queryKey: queryKeys.workspaceChannels(workspaceId) })
    void queryClient.invalidateQueries({ queryKey: queryKeys.workspaceDeliveries(workspaceId) })
  }
  const [kind, setKind] = useState<ChannelKind>('webhook')
  const [target, setTarget] = useState('')
  const [events, setEvents] = useState<ReadonlySet<NotificationEvent>>(
    new Set<NotificationEvent>(['run.failed']),
  )
  const [secret, setSecret] = useState<string | null>(null)
  const create = useMutation({
    mutationFn: (body: Parameters<typeof postChannel>[1]) => postChannel(workspaceId, body),
    onSuccess: (created) => {
      setSecret(created.secret)
      setTarget('')
      refresh()
    },
  })
  const remove = useMutation({
    mutationFn: (channelId: number) => deleteChannel(workspaceId, channelId),
    onSettled: refresh,
  })
  const test = useMutation({
    mutationFn: (channelId: number) => postChannelTest(workspaceId, channelId),
    onSettled: refresh,
  })

  const request = channelRequest(kind, target, events)
  const createError = asApiError(create.error)
  const toggle = (event: NotificationEvent): void => {
    const next = new Set(events)
    if (next.has(event)) next.delete(event)
    else next.add(event)
    setEvents(next)
  }
  const submit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault()
    if (request !== null) create.mutate(request)
  }

  return (
    <section className={SECTION}>
      <div className="flex flex-col gap-1">
        <h2 className="m-0 text-title-small">{t('section')}</h2>
        <p className="m-0 text-body-small text-fg-muted">{t('intro')}</p>
      </div>

      {secret === null ? null : <SecretReveal secret={secret} onDone={() => setSecret(null)} />}

      {channels.data === undefined || channels.data.items.length === 0 ? (
        <p className="m-0 text-body-small text-fg-subtle">{t('empty')}</p>
      ) : (
        <ul className="m-0 flex list-none flex-col divide-y divide-[var(--borderColor-muted)] rounded-medium border border-border-default p-0">
          {channels.data.items.map((channel) => (
            <li key={channel.id} className="flex flex-wrap items-center gap-3 px-4 py-2.5">
              <Badge>{t(`kinds.${channel.kind}`)}</Badge>
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <code className="truncate font-mono text-body-small">{channel.target}</code>
                <span className="truncate text-body-small text-fg-muted">
                  {channel.events.map((event) => t(`events.${event}`)).join(', ')}
                </span>
              </div>
              <Button
                size="small"
                loading={test.isPending && test.variables === channel.id}
                onClick={() => test.mutate(channel.id)}
              >
                {t('test')}
              </Button>
              <Button
                variant="invisible"
                size="small"
                aria-label={t('remove', { target: channel.target })}
                loading={remove.isPending && remove.variables === channel.id}
                onClick={() => remove.mutate(channel.id)}
              >
                <IconTrash />
              </Button>
            </li>
          ))}
        </ul>
      )}

      <form onSubmit={submit} className="flex flex-col gap-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
          <div className="sm:w-40">
            <Field label={t('kind')}>
              <Select
                size="large"
                value={kind}
                options={[
                  { value: 'webhook', label: t('kinds.webhook') },
                  { value: 'email', label: t('kinds.email') },
                ]}
                onChange={(event) => setKind(event.target.value === 'email' ? 'email' : 'webhook')}
              />
            </Field>
          </div>
          <div className="min-w-0 flex-1">
            <Field
              label={kind === 'webhook' ? t('url') : t('email')}
              error={
                createError === null
                  ? undefined
                  : createError.code === 'invalid_channel'
                    ? createError.message
                    : translateKey(root, workspaceErrorKey(createError))
              }
            >
              <Input
                value={target}
                maxLength={500}
                monospace={kind === 'webhook'}
                autoComplete="off"
                spellCheck={false}
                placeholder={
                  kind === 'webhook' ? 'https://hooks.example.com/script-sh' : 'you@example.com'
                }
                onChange={(event) => setTarget(event.target.value)}
              />
            </Field>
          </div>
        </div>
        <fieldset className="m-0 grid grid-cols-2 gap-2 border-0 p-0">
          <legend className="mb-1.5 text-body-medium text-weight-medium">{t('eventsLabel')}</legend>
          {NOTIFICATION_EVENTS.map((event) => (
            <label key={event} className="flex cursor-pointer items-center gap-2 text-body-small">
              <input
                type="checkbox"
                className="size-4 accent-[var(--fgColor-default)]"
                checked={events.has(event)}
                onChange={() => toggle(event)}
              />
              {t(`events.${event}`)}
            </label>
          ))}
        </fieldset>
        <div>
          <Button type="submit" loading={create.isPending} disabled={request === null}>
            {t('add')}
          </Button>
        </div>
      </form>

      <div className="flex flex-col gap-2">
        <h3 className="m-0 text-body-medium text-weight-medium">{t('log')}</h3>
        {deliveries.error !== null ? (
          <Flash tone="danger">{t('logFailed')}</Flash>
        ) : deliveries.data === undefined || deliveries.data.items.length === 0 ? (
          <p className="m-0 text-body-small text-fg-subtle">{t('logEmpty')}</p>
        ) : (
          <ul className="m-0 flex list-none flex-col divide-y divide-[var(--borderColor-muted)] rounded-medium border border-border-default p-0">
            {deliveries.data.items.map((delivery) => (
              <DeliveryRow key={delivery.id} delivery={delivery} />
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}
