'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useLocale, useTranslations } from 'next-intl'
import { type ReactNode, useState } from 'react'
import { cn } from '@/shared/lib/cn'
import { formatRelative } from '@/shared/lib/format/date'
import { ApiError } from '@/shared/lib/http/api-error'
import { queryKeys } from '@/shared/lib/query/query-keys'
import { Button } from '@/shared/ui/button'
import { Field } from '@/shared/ui/field'
import { IconRefresh, IconSearch } from '@/shared/ui/icon'
import { Input } from '@/shared/ui/input'
import {
  type CatalogModel,
  type ChatModel,
  getCatalog,
  postCatalogRefresh,
  postChatModel,
} from '../api/chat-models'
import type { Provider } from '../api/providers'
import {
  type CatalogFilter,
  chatModelRequest,
  isAllowed,
  type ModelPick,
  pickKey,
  priceUnknown,
  toolsUnknown,
  visibleModels,
} from '../model/chat-model-request'
import { ChatModelFacts } from './chat-model-facts'
import { useChatModelError } from './use-chat-model-error'

const PLATFORM = 'platform'
const FILTERS: readonly CatalogFilter[] = ['tools', 'priced', 'effort']
const CARD_LIMIT = 120

const CHIP =
  'rounded-full border px-2.5 py-1 text-body-small focus-visible:outline-2 aria-pressed:border-[var(--borderColor-accent-emphasis)] aria-pressed:bg-accent-muted aria-pressed:text-fg-accent'

function ProviderButton({
  workspaceId,
  provider,
  active,
  onSelect,
}: {
  workspaceId: string
  provider: Provider
  active: boolean
  onSelect(): void
}): ReactNode {
  const t = useTranslations('ai.chatModels')
  const locale = useLocale()
  const queryClient = useQueryClient()
  const catalog = useQuery({
    queryKey: queryKeys.aiCatalog(workspaceId, provider.id),
    queryFn: () => getCatalog(workspaceId, provider.id),
  })
  const refresh = useMutation({
    mutationFn: () => postCatalogRefresh(workspaceId, provider.id),
    onSuccess: () => {
      window.setTimeout(() => {
        void queryClient.invalidateQueries({
          queryKey: queryKeys.aiCatalog(workspaceId, provider.id),
        })
      }, 3000)
    },
  })
  const data = catalog.data
  const state =
    data === undefined
      ? null
      : data.outcome === 'invalid_key' || data.outcome === 'unsupported'
        ? t(`outcomes.${data.outcome}`)
        : data.refreshed_at === null
          ? t('neverRefreshed')
          : t('refreshed', { time: formatRelative(data.refreshed_at, locale) })
  const limited = ApiError.is(refresh.error) && refresh.error.status === 429

  return (
    <li
      className={cn(
        'flex flex-col gap-1 rounded-medium px-3 py-2',
        active ? 'bg-selected' : 'hover:bg-hover',
      )}
    >
      <button
        type="button"
        aria-pressed={active}
        onClick={onSelect}
        className="text-left text-body-medium text-weight-medium focus-visible:outline-2"
      >
        {provider.name}
      </button>
      {state === null ? null : <span className="text-body-small text-fg-muted">{state}</span>}
      {data !== undefined && !data.complete && data.refreshed_at !== null ? (
        <span className="text-body-small text-fg-attention">{t('incomplete')}</span>
      ) : null}
      {active ? (
        <span className="flex flex-wrap items-center gap-2">
          <Button size="small" loading={refresh.isPending} onClick={() => refresh.mutate()}>
            <IconRefresh />
            {t('refresh')}
          </Button>
          {refresh.isSuccess ? (
            <span className="text-body-small text-fg-muted">{t('refreshQueued')}</span>
          ) : limited ? (
            <span className="text-body-small text-fg-attention">{t('refreshLimited')}</span>
          ) : null}
        </span>
      ) : null}
    </li>
  )
}

function ModelCard({
  entry,
  provider,
  allowed,
  pick,
  error,
  onToggle,
  onChange,
}: {
  entry: CatalogModel
  provider: Provider
  allowed: boolean
  pick: ModelPick | undefined
  error: string | null
  onToggle(): void
  onChange(change: Partial<ModelPick>): void
}): ReactNode {
  const t = useTranslations('ai.chatModels')
  const name = entry.name ?? entry.model
  const noTools = entry.tool_calling === false
  const selectable = !allowed && !noTools
  const status = allowed
    ? t('added')
    : noTools
      ? t('noTools')
      : toolsUnknown(entry)
        ? t('toolsUnknown')
        : null

  return (
    <li
      className={cn(
        'flex flex-col gap-2 rounded-medium border p-3',
        pick === undefined
          ? 'border-border-default'
          : 'border-[var(--borderColor-accent-emphasis)]',
        selectable ? '' : 'opacity-70',
      )}
    >
      <label className={cn('flex items-start gap-2', selectable ? 'cursor-pointer' : '')}>
        <input
          type="checkbox"
          className="mt-1"
          aria-label={t('select', { name })}
          checked={pick !== undefined || allowed}
          disabled={!selectable}
          onChange={onToggle}
        />
        <span className="flex min-w-0 flex-col gap-0.5">
          <span className="truncate text-body-medium text-weight-medium" title={name}>
            {name}
          </span>
          {entry.name === null ? null : (
            <code className="truncate text-body-small text-fg-muted">{entry.model}</code>
          )}
          <ChatModelFacts
            contextWindow={entry.context_window}
            input={entry.input_usd_per_mtok}
            output={entry.output_usd_per_mtok}
            priced={false}
            extra={entry.effort === true ? [t('filters.effort')] : []}
          />
          {status === null ? null : <span className="text-body-small text-fg-muted">{status}</span>}
        </span>
      </label>
      {pick === undefined ? null : (
        <div className="flex flex-col gap-2 pl-6">
          {toolsUnknown(entry) ? (
            <label className="flex items-start gap-2 text-body-small">
              <input
                type="checkbox"
                className="mt-0.5"
                checked={pick.testTools}
                onChange={(event) => onChange({ testTools: event.target.checked })}
              />
              {t('testTools')}
            </label>
          ) : null}
          {entry.effort === null ? (
            <label className="flex items-start gap-2 text-body-small">
              <input
                type="checkbox"
                className="mt-0.5"
                checked={pick.askEffort}
                onChange={(event) => onChange({ askEffort: event.target.checked })}
              />
              {t('askEffort')}
            </label>
          ) : null}
          {priceUnknown(provider.kind, entry) ? (
            <div className="grid grid-cols-2 gap-2">
              <Field label={t('inputPrice')}>
                <Input
                  inputMode="decimal"
                  value={pick.input}
                  onChange={(event) => onChange({ input: event.target.value })}
                />
              </Field>
              <Field label={t('outputPrice')}>
                <Input
                  inputMode="decimal"
                  value={pick.output}
                  onChange={(event) => onChange({ output: event.target.value })}
                />
              </Field>
            </div>
          ) : null}
          {chatModelRequest(pick) === null ? (
            <span className="text-body-small text-fg-attention">{t('needsDetails')}</span>
          ) : null}
        </div>
      )}
      {error === null ? null : <span className="text-body-small text-fg-danger">{error}</span>}
    </li>
  )
}

function CatalogGrid({
  workspaceId,
  provider,
  allowed,
  picks,
  errors,
  onToggle,
  onChange,
}: {
  workspaceId: string
  provider: Provider
  allowed: readonly ChatModel[]
  picks: ReadonlyMap<string, ModelPick>
  errors: ReadonlyMap<string, string>
  onToggle(entry: CatalogModel): void
  onChange(key: string, change: Partial<ModelPick>): void
}): ReactNode {
  const t = useTranslations('ai.chatModels')
  const [query, setQuery] = useState('')
  const [filters, setFilters] = useState<ReadonlySet<CatalogFilter>>(new Set())
  const catalog = useQuery({
    queryKey: queryKeys.aiCatalog(workspaceId, provider.id),
    queryFn: () => getCatalog(workspaceId, provider.id),
  })
  const shown = visibleModels(catalog.data?.models ?? [], query, filters)

  return (
    <div className="flex min-w-0 flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-48 flex-1">
          <IconSearch className="-translate-y-1/2 pointer-events-none absolute top-1/2 left-2.5 z-10 text-fg-muted" />
          <Input
            aria-label={t('search')}
            placeholder={t('search')}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className="pl-8"
          />
        </div>
        {FILTERS.map((filter) => (
          <button
            key={filter}
            type="button"
            aria-pressed={filters.has(filter)}
            className={cn(CHIP, 'border-border-default text-fg-muted')}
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
      </div>
      {catalog.data === undefined ? null : shown.length === 0 ? (
        <p className="m-0 text-body-small text-fg-muted">{t('noMatch')}</p>
      ) : (
        <ul className="m-0 grid max-h-[32rem] list-none grid-cols-[repeat(auto-fill,minmax(15rem,1fr))] gap-2 overflow-y-auto p-0 pr-1">
          {shown.slice(0, CARD_LIMIT).map((entry) => {
            const key = pickKey(provider.id, entry.model)
            return (
              <ModelCard
                key={key}
                entry={entry}
                provider={provider}
                allowed={isAllowed(allowed, provider.id, entry.model)}
                pick={picks.get(key)}
                error={errors.get(key) ?? null}
                onToggle={() => onToggle(entry)}
                onChange={(change) => onChange(key, change)}
              />
            )
          })}
        </ul>
      )}
    </div>
  )
}

function PlatformCard({
  workspaceId,
  allowed,
  refresh,
}: {
  workspaceId: string
  allowed: readonly ChatModel[]
  refresh: () => void
}): ReactNode {
  const t = useTranslations('ai.chatModels')
  const errorOf = useChatModelError()
  const add = useMutation({
    mutationFn: () => postChatModel(workspaceId, {}),
    onSettled: refresh,
  })
  const listed = allowed.some((entry) => entry.source === 'platform')
  const failure = errorOf(add.error)
  return (
    <div className="flex flex-col items-start gap-2 rounded-medium border border-border-default p-3">
      <span className="text-body-medium text-weight-medium">{t('platform')}</span>
      <span className="text-body-small text-fg-muted">{t('platformNote')}</span>
      {listed ? (
        <span className="text-body-small text-fg-muted">{t('added')}</span>
      ) : (
        <Button size="small" loading={add.isPending} onClick={() => add.mutate()}>
          {t('addPlatform')}
        </Button>
      )}
      {failure === null ? null : <span className="text-body-small text-fg-danger">{failure}</span>}
    </div>
  )
}

export function ModelBrowser({
  workspaceId,
  allowed,
  providers,
  refresh,
}: {
  workspaceId: string
  allowed: readonly ChatModel[]
  providers: readonly Provider[]
  refresh: () => void
}): ReactNode {
  const t = useTranslations('ai.chatModels')
  const errorOf = useChatModelError()
  const [source, setSource] = useState<string>(providers[0]?.id ?? PLATFORM)
  const [picks, setPicks] = useState<ReadonlyMap<string, ModelPick>>(new Map())
  const [errors, setErrors] = useState<ReadonlyMap<string, string>>(new Map())
  const [adding, setAdding] = useState(false)
  const provider = providers.find((item) => item.id === source)
  const ready = [...picks.values()].every((pick) => chatModelRequest(pick) !== null)

  const toggle = (owner: Provider, entry: CatalogModel): void => {
    const key = pickKey(owner.id, entry.model)
    setPicks((current) => {
      const next = new Map(current)
      if (next.has(key)) next.delete(key)
      else
        next.set(key, {
          providerId: owner.id,
          providerKind: owner.kind,
          entry,
          testTools: false,
          askEffort: false,
          input: '',
          output: '',
        })
      return next
    })
  }

  const change = (key: string, update: Partial<ModelPick>): void => {
    setPicks((current) => {
      const pick = current.get(key)
      if (pick === undefined) return current
      return new Map(current).set(key, { ...pick, ...update })
    })
  }

  const addAll = async (): Promise<void> => {
    setAdding(true)
    const failed = new Map<string, string>()
    const left = new Map(picks)
    for (const [key, pick] of picks) {
      const body = chatModelRequest(pick)
      if (body === null) continue
      try {
        await postChatModel(workspaceId, body)
        left.delete(key)
      } catch (cause) {
        failed.set(key, errorOf(cause) ?? '')
      }
    }
    setPicks(left)
    setErrors(failed)
    setAdding(false)
    refresh()
  }

  return (
    <div className="grid grid-cols-1 gap-4 rounded-medium border border-border-default p-4 md:grid-cols-[14rem_minmax(0,1fr)]">
      <div className="flex flex-col gap-2">
        <span className="text-body-small text-fg-muted">{t('providers')}</span>
        <ul className="m-0 flex list-none flex-col gap-1 p-0">
          {providers.map((item) => (
            <ProviderButton
              key={item.id}
              workspaceId={workspaceId}
              provider={item}
              active={item.id === source}
              onSelect={() => setSource(item.id)}
            />
          ))}
          <li
            className={cn(
              'rounded-medium px-3 py-2',
              source === PLATFORM ? 'bg-selected' : 'hover:bg-hover',
            )}
          >
            <button
              type="button"
              aria-pressed={source === PLATFORM}
              onClick={() => setSource(PLATFORM)}
              className="text-left text-body-medium text-weight-medium focus-visible:outline-2"
            >
              {t('platform')}
            </button>
          </li>
        </ul>
        {providers.length === 0 ? (
          <p className="m-0 text-body-small text-fg-muted">{t('noProviders')}</p>
        ) : null}
      </div>
      <div className="flex min-w-0 flex-col gap-3">
        {provider === undefined ? (
          <PlatformCard workspaceId={workspaceId} allowed={allowed} refresh={refresh} />
        ) : (
          <CatalogGrid
            key={provider.id}
            workspaceId={workspaceId}
            provider={provider}
            allowed={allowed}
            picks={picks}
            errors={errors}
            onToggle={(entry) => toggle(provider, entry)}
            onChange={change}
          />
        )}
        {picks.size === 0 ? null : (
          <div className="flex justify-end">
            <Button
              variant="primary"
              disabled={!ready}
              loading={adding}
              onClick={() => void addAll()}
            >
              {t('addSelected', { count: picks.size })}
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}
