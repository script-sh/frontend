'use client'

import { useMutation, useQueries, useQueryClient } from '@tanstack/react-query'
import { useLocale, useTranslations } from 'next-intl'
import { type FormEvent, type ReactNode, useMemo, useState } from 'react'
import { queryKeys } from '@/shared/lib/query/query-keys'
import { BrandLogo } from '@/shared/ui/brand-logo'
import { Button } from '@/shared/ui/button'
import { Dialog } from '@/shared/ui/dialog'
import { Field } from '@/shared/ui/field'
import { Flash } from '@/shared/ui/flash'
import { IconCircleCheck, IconKey, IconRefresh, IconSearch } from '@/shared/ui/icon'
import { Input } from '@/shared/ui/input'
import { Skeleton } from '@/shared/ui/skeleton'
import {
  type CatalogModel,
  type ChatModel,
  getCatalog,
  postCatalogRefresh,
  postChatModel,
} from '../api/chat-models'
import type { Provider } from '../api/providers'
import { modelBrand, prettyModel, providerBrand } from '../model/brands'
import {
  type CatalogFilter,
  chatModelRequest,
  isAllowed,
  type ModelPick,
  priceUnknown,
  visibleModels,
} from '../model/chat-model-request'
import { usd } from '../model/money'
import { useAiPermissionError } from './use-ai-permission-error'
import { useChatModelError } from './use-chat-model-error'

const FILTERS: readonly CatalogFilter[] = ['tools', 'effort', 'priced']
const ROW_LIMIT = 80
const PLATFORM = 'platform'

const CHIP =
  'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-body-small transition-colors duration-[var(--duration-fast)] focus-visible:outline-2 aria-pressed:border-[var(--borderColor-accent-emphasis)] aria-pressed:bg-accent-muted aria-pressed:text-fg-accent border-border-default text-fg-muted hover:text-fg-default'

function ModelRow({
  workspaceId,
  provider,
  entry,
  added,
  refresh,
}: {
  workspaceId: string
  provider: Provider
  entry: CatalogModel
  added: boolean
  refresh: () => void
}): ReactNode {
  const t = useTranslations('aiSettings.add')
  const locale = useLocale()
  const errorOf = useChatModelError()
  const refreshAccess = useAiPermissionError()
  const [asking, setAsking] = useState(false)
  const [input, setInput] = useState('')
  const [output, setOutput] = useState('')
  const pick: ModelPick = {
    providerId: provider.id,
    providerKind: provider.kind,
    entry,
    testTools: true,
    askEffort: entry.effort === null,
    input,
    output,
  }
  const body = chatModelRequest(pick)
  const add = useMutation({
    mutationFn: () => {
      if (body === null) throw new Error('incomplete')
      return postChatModel(workspaceId, body)
    },
    onError: refreshAccess,
    onSettled: refresh,
  })
  const noTools = entry.tool_calling === false
  const needsPrice = priceUnknown(provider.kind, entry)
  const context =
    entry.context_window === null
      ? null
      : new Intl.NumberFormat(locale, { notation: 'compact' }).format(entry.context_window)
  const name = entry.name ?? prettyModel(entry.model)
  const failure = errorOf(add.error)
  const done = added || add.isSuccess

  const submitPrices = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault()
    if (body !== null && !add.isPending) add.mutate()
  }

  return (
    <li className="flex flex-col gap-2 px-4 py-3">
      <div className="flex items-center gap-3">
        <BrandLogo brand={modelBrand(entry.model, provider.kind)} fallback={name} />
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-body-medium text-weight-medium">{name}</span>
          <span className="truncate text-body-small text-fg-muted">
            {[provider.name, context === null ? null : t('context', { tokens: context })]
              .filter((part) => part !== null)
              .join(' · ')}
          </span>
        </div>
        <span className="hidden w-28 shrink-0 text-right text-body-small text-fg-muted tabular-nums sm:block">
          {entry.input_usd_per_mtok === null || entry.output_usd_per_mtok === null
            ? t('noPrice')
            : t('price', {
                input: usd(entry.input_usd_per_mtok),
                output: usd(entry.output_usd_per_mtok),
              })}
        </span>
        <div className="flex w-24 shrink-0 justify-end">
          {done ? (
            <span className="inline-flex items-center gap-1 text-body-small text-fg-success">
              <IconCircleCheck size={16} />
              {t('added')}
            </span>
          ) : noTools ? (
            <span className="text-body-small text-fg-muted">{t('noTools')}</span>
          ) : (
            <Button
              size="small"
              loading={add.isPending}
              onClick={() => (needsPrice ? setAsking((open) => !open) : add.mutate())}
            >
              {t('addShort')}
            </Button>
          )}
        </div>
      </div>
      {asking && !done ? (
        <form onSubmit={submitPrices} className="flex flex-wrap items-end gap-2 pl-11">
          <div className="w-32">
            <Field label={t('inputPrice')}>
              <Input
                inputMode="decimal"
                value={input}
                onChange={(event) => setInput(event.target.value)}
                autoComplete="off"
              />
            </Field>
          </div>
          <div className="w-32">
            <Field label={t('outputPrice')}>
              <Input
                inputMode="decimal"
                value={output}
                onChange={(event) => setOutput(event.target.value)}
                autoComplete="off"
              />
            </Field>
          </div>
          <Button
            type="submit"
            size="small"
            variant="primary"
            disabled={body === null}
            loading={add.isPending}
          >
            {t('addShort')}
          </Button>
        </form>
      ) : null}
      {failure === null ? null : (
        <span className="pl-11 text-body-small text-fg-danger">{failure}</span>
      )}
    </li>
  )
}

function PlatformRow({
  workspaceId,
  added,
  refresh,
}: {
  workspaceId: string
  added: boolean
  refresh: () => void
}): ReactNode {
  const t = useTranslations('aiSettings.add')
  const errorOf = useChatModelError()
  const refreshAccess = useAiPermissionError()
  const add = useMutation({
    mutationFn: () => postChatModel(workspaceId, {}),
    onError: refreshAccess,
    onSettled: refresh,
  })
  const done = added || add.isSuccess
  const failure = errorOf(add.error)
  return (
    <li className="flex flex-col gap-1 px-4 py-3">
      <div className="flex items-center gap-3">
        <BrandLogo brand="scriptsh" fallback="script.sh" />
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="text-body-medium text-weight-medium">{t('platform')}</span>
          <span className="text-body-small text-fg-muted">{t('platformNote')}</span>
        </div>
        <div className="flex w-24 shrink-0 justify-end">
          {done ? (
            <span className="inline-flex items-center gap-1 text-body-small text-fg-success">
              <IconCircleCheck size={16} />
              {t('added')}
            </span>
          ) : (
            <Button size="small" loading={add.isPending} onClick={() => add.mutate()}>
              {t('addShort')}
            </Button>
          )}
        </div>
      </div>
      {failure === null ? null : (
        <span className="pl-11 text-body-small text-fg-danger">{failure}</span>
      )}
    </li>
  )
}

function ManualRow({
  workspaceId,
  provider,
  refresh,
}: {
  workspaceId: string
  provider: Provider
  refresh: () => void
}): ReactNode {
  const t = useTranslations('aiSettings.add')
  const errorOf = useChatModelError()
  const [model, setModel] = useState('')
  const [input, setInput] = useState('')
  const [output, setOutput] = useState('')
  const entry: CatalogModel = {
    model: model.trim(),
    name: null,
    context_window: null,
    max_output_tokens: null,
    input_usd_per_mtok: null,
    output_usd_per_mtok: null,
    price_source: null,
    tool_calling: null,
    effort: null,
    forced_tools: null,
    image_input: null,
    missing: false,
    last_seen_at: '',
  }
  const body = chatModelRequest({
    providerId: provider.id,
    providerKind: provider.kind,
    entry,
    testTools: true,
    askEffort: true,
    input,
    output,
  })
  const add = useMutation({
    mutationFn: () => {
      if (body === null) throw new Error('incomplete')
      return postChatModel(workspaceId, body)
    },
    onSuccess: () => {
      setModel('')
      setInput('')
      setOutput('')
    },
    onSettled: refresh,
  })
  const failure = errorOf(add.error)
  return (
    <form
      className="flex flex-col gap-2 border-border-muted border-t px-4 py-3"
      onSubmit={(event) => {
        event.preventDefault()
        if (body !== null && !add.isPending) add.mutate()
      }}
    >
      <span className="text-body-small text-fg-muted">{t('manual', { name: provider.name })}</span>
      <div className="flex flex-wrap items-end gap-2">
        <div className="min-w-48 flex-1">
          <Field label={t('modelId')}>
            <Input
              value={model}
              maxLength={200}
              monospace
              autoComplete="off"
              spellCheck={false}
              onChange={(event) => setModel(event.target.value)}
            />
          </Field>
        </div>
        <div className="w-28">
          <Field label={t('inputPrice')}>
            <Input
              inputMode="decimal"
              value={input}
              onChange={(event) => setInput(event.target.value)}
            />
          </Field>
        </div>
        <div className="w-28">
          <Field label={t('outputPrice')}>
            <Input
              inputMode="decimal"
              value={output}
              onChange={(event) => setOutput(event.target.value)}
            />
          </Field>
        </div>
        <Button
          type="submit"
          size="small"
          variant="primary"
          disabled={body === null}
          loading={add.isPending}
        >
          {t('addShort')}
        </Button>
      </div>
      {failure === null ? null : <span className="text-body-small text-fg-danger">{failure}</span>}
    </form>
  )
}

export function AddModelDialog({
  open,
  initialSource,
  onOpenChange,
  workspaceId,
  allowed,
  providers,
  refresh,
  onConnectKey,
}: {
  open: boolean
  initialSource: string
  onOpenChange(open: boolean): void
  workspaceId: string
  allowed: readonly ChatModel[]
  providers: readonly Provider[]
  refresh: () => void
  onConnectKey: (() => void) | null
}): ReactNode {
  const t = useTranslations('aiSettings.add')
  const close = useTranslations('common')
  const queryClient = useQueryClient()
  const [source, setSource] = useState<string>(initialSource)
  const [query, setQuery] = useState('')
  const [filters, setFilters] = useState<ReadonlySet<CatalogFilter>>(new Set())
  const [refreshing, setRefreshing] = useState(false)
  const catalogs = useQueries({
    queries: providers.map((provider) => ({
      queryKey: queryKeys.aiCatalog(workspaceId, provider.id),
      queryFn: () => getCatalog(workspaceId, provider.id),
      enabled: open,
    })),
  })
  const active = providers.filter((provider) => source === 'all' || provider.id === source)
  const rows = useMemo(
    () =>
      active
        .flatMap((provider) => {
          const index = providers.findIndex((item) => item.id === provider.id)
          const models = catalogs[index]?.data?.models ?? []
          return visibleModels(models, query, filters).map((entry) => ({ provider, entry }))
        })
        .map((row, order) => ({
          ...row,
          order,
          known: modelBrand(row.entry.model, row.provider.kind) !== null,
        }))
        .sort(
          (left, right) => Number(right.known) - Number(left.known) || left.order - right.order,
        ),
    [active, catalogs, providers, query, filters],
  )
  const total = active.reduce((sum, provider) => {
    const index = providers.findIndex((item) => item.id === provider.id)
    return sum + (catalogs[index]?.data?.models.filter((entry) => !entry.missing).length ?? 0)
  }, 0)
  const loading = active.some((provider) => {
    const index = providers.findIndex((item) => item.id === provider.id)
    return catalogs[index]?.isPending === true
  })
  const platformListed = allowed.some((entry) => entry.source === 'platform')
  const manualProvider = providers.find(
    (provider) =>
      provider.kind === 'openai_compatible' && (source === 'all' || source === provider.id),
  )
  const stale =
    active.length === 1
      ? catalogs[providers.findIndex((p) => p.id === active[0]?.id)]?.data
      : undefined
  const showPlatform = (source === 'all' || source === PLATFORM) && query.trim() === ''

  const refreshCatalog = async (): Promise<void> => {
    setRefreshing(true)
    await Promise.allSettled(active.map((provider) => postCatalogRefresh(workspaceId, provider.id)))
    window.setTimeout(() => {
      for (const provider of active) {
        void queryClient.invalidateQueries({
          queryKey: queryKeys.aiCatalog(workspaceId, provider.id),
        })
      }
      setRefreshing(false)
    }, 3000)
  }

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={t('title')}
      closeLabel={close('close')}
      size="large"
      className="h-[40rem]"
    >
      <div className="flex min-h-0 flex-1 flex-col gap-4">
        <div className="relative">
          <IconSearch className="-translate-y-1/2 pointer-events-none absolute top-1/2 left-3 z-10 text-fg-muted" />
          <Input
            aria-label={t('search')}
            placeholder={total > 0 ? t('searchCount', { count: total }) : t('search')}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className="h-11 pl-10"
            autoFocus
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            aria-pressed={source === 'all'}
            className={CHIP}
            onClick={() => setSource('all')}
          >
            {t('all')}
          </button>
          {providers.map((provider) => (
            <button
              key={provider.id}
              type="button"
              aria-pressed={source === provider.id}
              className={CHIP}
              onClick={() => setSource(provider.id)}
            >
              <BrandLogo
                brand={providerBrand(provider.kind)}
                fallback={provider.name}
                size="small"
                className="size-4 rounded-small border-0 bg-transparent"
              />
              {provider.name}
            </button>
          ))}
          <button
            type="button"
            aria-pressed={source === PLATFORM}
            className={CHIP}
            onClick={() => setSource(PLATFORM)}
          >
            {t('platformShort')}
          </button>
          <span className="ml-auto flex flex-wrap gap-2">
            {FILTERS.map((filter) => (
              <button
                key={filter}
                type="button"
                aria-pressed={filters.has(filter)}
                className={CHIP}
                onClick={() =>
                  setFilters((current) => {
                    const next = new Set(current)
                    if (next.has(filter)) next.delete(filter)
                    else next.add(filter)
                    return next
                  })
                }
              >
                {t(`filters.${filter}`)}
              </button>
            ))}
          </span>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto rounded-large border border-border-default">
          {source === PLATFORM ? (
            <ul className="m-0 list-none p-0">
              <PlatformRow workspaceId={workspaceId} added={platformListed} refresh={refresh} />
            </ul>
          ) : (
            <ul className="m-0 flex list-none flex-col divide-y divide-[var(--borderColor-muted)] p-0">
              {showPlatform ? (
                <PlatformRow workspaceId={workspaceId} added={platformListed} refresh={refresh} />
              ) : null}
              {loading ? (
                <li className="p-4">
                  <Skeleton height={48} radius="medium" />
                </li>
              ) : rows.length === 0 ? (
                <li className="flex flex-col items-center gap-3 px-4 py-10 text-center">
                  <span className="text-body-medium text-fg-muted">
                    {providers.length === 0 ? t('noKeys') : t('noMatch')}
                  </span>
                  {providers.length === 0 && onConnectKey !== null ? (
                    <Button size="small" variant="primary" onClick={onConnectKey}>
                      <IconKey />
                      {t('connectKey')}
                    </Button>
                  ) : null}
                </li>
              ) : (
                rows
                  .slice(0, ROW_LIMIT)
                  .map(({ provider, entry }) => (
                    <ModelRow
                      key={`${provider.id}/${entry.model}`}
                      workspaceId={workspaceId}
                      provider={provider}
                      entry={entry}
                      added={isAllowed(allowed, provider.id, entry.model)}
                      refresh={refresh}
                    />
                  ))
              )}
            </ul>
          )}
          {manualProvider === undefined || source === PLATFORM ? null : (
            <ManualRow workspaceId={workspaceId} provider={manualProvider} refresh={refresh} />
          )}
        </div>
        <div className="flex items-center justify-between gap-3 text-body-small text-fg-muted">
          <span className="flex items-center gap-2">
            {stale === undefined || active.length !== 1 ? null : (
              <>
                <Button
                  size="small"
                  variant="invisible"
                  loading={refreshing}
                  onClick={() => void refreshCatalog()}
                >
                  <IconRefresh />
                  {t('refresh')}
                </Button>
                {stale.outcome === 'invalid_key' ? (
                  <span className="text-fg-danger">{t('keyRejected')}</span>
                ) : null}
              </>
            )}
            {rows.length > ROW_LIMIT
              ? t('showing', { shown: ROW_LIMIT, total: rows.length })
              : null}
          </span>
          {providers.length === 0 || onConnectKey === null ? null : (
            <Button size="small" variant="invisible" onClick={onConnectKey}>
              <IconKey />
              {t('connectKey')}
            </Button>
          )}
        </div>
        {catalogs.some((catalog) => catalog.isError) ? (
          <Flash tone="danger">{t('catalogError')}</Flash>
        ) : null}
      </div>
    </Dialog>
  )
}
