'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useLocale, useTranslations } from 'next-intl'
import { type FormEvent, type ReactNode, useId, useRef, useState } from 'react'
import { translateKey } from '@/shared/i18n/translate-key'
import { errorCopyKey } from '@/shared/lib/errors/error-copy'
import { formatRelative } from '@/shared/lib/format/date'
import { ApiError } from '@/shared/lib/http/api-error'
import { normalizeThrown } from '@/shared/lib/http/normalize-error'
import { queryKeys } from '@/shared/lib/query/query-keys'
import { BrandLogo } from '@/shared/ui/brand-logo'
import { Button } from '@/shared/ui/button'
import { ConfirmDialog } from '@/shared/ui/confirm-dialog'
import { Dialog } from '@/shared/ui/dialog'
import { Field } from '@/shared/ui/field'
import { Flash } from '@/shared/ui/flash'
import {
  IconCircleCheck,
  IconExternal,
  IconKebab,
  IconKey,
  IconPencil,
  IconPlus,
  IconPower,
  IconRefresh,
  IconTrash,
} from '@/shared/ui/icon'
import { Input } from '@/shared/ui/input'
import { Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from '@/shared/ui/menu'
import { PasswordInput } from '@/shared/ui/password-input'
import { Skeleton } from '@/shared/ui/skeleton'
import { getChatModels } from '../api/chat-models'
import {
  deleteProvider,
  getProviders,
  PROVIDER_KINDS,
  type Provider,
  type ProviderKind,
  type ProviderStatus,
  patchProvider,
  postProvider,
  postProviderTest,
} from '../api/providers'
import { providerBrand } from '../model/brands'
import { MAX_BASE_URL, MAX_KEY, MAX_NAME, providerRequest } from '../model/provider-request'
import { AiList, AiSection } from './ai-section'
import { useAiPermissionError } from './use-ai-permission-error'

const KEY_PAGES: Record<ProviderKind, string | null> = {
  openrouter: 'https://openrouter.ai/keys',
  openai: 'https://platform.openai.com/api-keys',
  anthropic: 'https://console.anthropic.com/settings/keys',
  openai_compatible: null,
}

const STATUS_DOT: Record<ProviderStatus, string> = {
  ok: 'bg-[var(--fgColor-success)]',
  unfunded: 'bg-[var(--fgColor-attention)]',
  down: 'bg-[var(--fgColor-attention)]',
  invalid: 'bg-[var(--fgColor-danger)]',
}

const OWN_CODES = new Set([
  'ai_invalid_base_url',
  'ai_provider_name_taken',
  'ai_provider_limit',
  'ai_providers_disabled',
  'ai_test_rate_limited',
  'ai_provider_in_use',
  'validation_error',
])

function useErrorText(): (cause: unknown) => string | null {
  const root = useTranslations()
  return (cause) => {
    if (cause === null) return null
    const error = ApiError.is(cause) ? cause : normalizeThrown(cause)
    return OWN_CODES.has(error.code)
      ? error.message
      : translateKey(root, errorCopyKey(error, 'generic'))
  }
}

function uniqueName(label: string, taken: readonly Provider[]): string {
  const names = new Set(taken.map((provider) => provider.name))
  if (!names.has(label)) return label
  let index = 2
  while (names.has(`${label} ${index}`)) index += 1
  return `${label} ${index}`
}

function ConnectDialog({
  workspaceId,
  open,
  kind,
  onKind,
  onOpenChange,
  providers,
  onConnected,
}: {
  workspaceId: string
  open: boolean
  kind: ProviderKind | null
  onKind(kind: ProviderKind | null): void
  onOpenChange(open: boolean): void
  providers: readonly Provider[]
  onConnected: (provider: Provider) => void
}): ReactNode {
  const t = useTranslations('aiSettings.keys')
  const common = useTranslations('common')
  const errorText = useErrorText()
  const queryClient = useQueryClient()
  const refreshAccess = useAiPermissionError()
  const [key, setKey] = useState('')
  const [baseUrl, setBaseUrl] = useState('')
  const [created, setCreated] = useState<Provider | null>(null)
  const formId = useId()
  const label = kind === null ? '' : t(`kinds.${kind}`)
  const name = kind === null ? '' : uniqueName(label, providers)
  const request = kind === null ? null : providerRequest(kind, name, key, baseUrl)
  const connect = useMutation({
    mutationFn: () => {
      if (request === null) throw new Error('incomplete')
      return postProvider(workspaceId, request)
    },
    onSuccess: (provider) => {
      setKey('')
      setCreated(provider)
      void queryClient.invalidateQueries({ queryKey: queryKeys.aiProviders(workspaceId) })
    },
    onError: refreshAccess,
    gcTime: 0,
  })
  const reset = (): void => {
    setKey('')
    setBaseUrl('')
    setCreated(null)
    connect.reset()
  }
  const close = (next: boolean): void => {
    if (!next) {
      reset()
      onKind(null)
    }
    onOpenChange(next)
  }
  const submit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault()
    if (request !== null && !connect.isPending) connect.mutate()
  }
  const page = kind === null ? null : KEY_PAGES[kind]

  if (created !== null && kind !== null) {
    return (
      <Dialog
        open={open}
        onOpenChange={close}
        title={t('connected', { name: label })}
        closeLabel={common('close')}
        icon={<IconCircleCheck size={24} className="mt-1 text-fg-success" />}
        footer={
          <>
            <Button onClick={() => close(false)}>{t('later')}</Button>
            <Button
              variant="primary"
              onClick={() => {
                const provider = created
                close(false)
                onConnected(provider)
              }}
            >
              {t('chooseModels')}
            </Button>
          </>
        }
      >
        <p className="m-0 text-body-medium text-fg-muted">{t('connectedHint')}</p>
      </Dialog>
    )
  }

  if (kind === null) {
    return (
      <Dialog
        open={open}
        onOpenChange={close}
        title={t('connectTitle')}
        closeLabel={common('close')}
        size="medium"
      >
        <ProviderTiles onPick={onKind} />
      </Dialog>
    )
  }

  const error = errorText(connect.error)
  return (
    <Dialog
      open={open}
      onOpenChange={close}
      title={t('connectKind', { name: label })}
      closeLabel={common('close')}
      icon={<BrandLogo brand={providerBrand(kind)} fallback={label} size="large" />}
      footer={
        <>
          <Button onClick={() => onKind(null)}>{common('cancel')}</Button>
          <Button
            type="submit"
            form={formId}
            variant="primary"
            disabled={request === null}
            loading={connect.isPending}
          >
            {t('connect')}
          </Button>
        </>
      }
    >
      <form id={formId} onSubmit={submit} className="flex flex-col gap-4">
        {page === null ? null : (
          <a
            href={page}
            target="_blank"
            rel="noreferrer"
            className="inline-flex w-fit items-center gap-1.5 text-body-small text-fg-accent hover:underline"
          >
            {t('getKey')}
            <IconExternal size={14} />
          </a>
        )}
        {kind === 'openai_compatible' ? (
          <Field label={t('baseUrl')}>
            <Input
              value={baseUrl}
              maxLength={MAX_BASE_URL}
              placeholder="https://api.together.xyz/v1"
              monospace
              autoComplete="off"
              spellCheck={false}
              onChange={(event) => setBaseUrl(event.target.value)}
            />
          </Field>
        ) : null}
        <Field label={t('apiKey')}>
          <PasswordInput
            autoFocus
            value={key}
            maxLength={MAX_KEY}
            autoComplete="off"
            placeholder={kind === 'openrouter' ? 'sk-or-v1-…' : 'sk-…'}
            onChange={(event) => setKey(event.target.value)}
          />
        </Field>
        {error === null ? null : <Flash tone="danger">{error}</Flash>}
      </form>
    </Dialog>
  )
}

const TILE_HINT = {
  openrouter: 'openrouterHint',
  openai: 'openaiHint',
  anthropic: 'anthropicHint',
  openai_compatible: 'otherHint',
} as const

function ProviderTiles({ onPick }: { onPick(kind: ProviderKind): void }): ReactNode {
  const t = useTranslations('aiSettings.keys')
  return (
    <ul className="m-0 grid list-none grid-cols-2 gap-3 p-0 md:grid-cols-4">
      {PROVIDER_KINDS.map((kind) => (
        <li key={kind}>
          <button
            type="button"
            onClick={() => onPick(kind)}
            className="relative flex h-full w-full flex-col items-start gap-3 rounded-large border border-border-default bg-default p-4 text-left transition-colors duration-[var(--duration-fast)] hover:border-[var(--borderColor-accent-emphasis)] hover:bg-hover focus-visible:outline-2"
          >
            <BrandLogo brand={providerBrand(kind)} fallback={t(`kinds.${kind}`)} size="large" />
            <span className="flex flex-col gap-0.5">
              <span className="text-body-medium text-weight-semibold">
                {kind === 'openai_compatible' ? t('other') : t(`kinds.${kind}`)}
              </span>
              <span className="text-body-small text-fg-muted">{t(TILE_HINT[kind])}</span>
            </span>
            {kind === 'openrouter' ? (
              <span className="absolute top-3 right-3 rounded-full bg-accent-muted px-2 py-0.5 text-body-small text-fg-accent">
                {t('recommended')}
              </span>
            ) : null}
          </button>
        </li>
      ))}
    </ul>
  )
}

function OneFieldDialog({
  open,
  onOpenChange,
  title,
  label,
  secret,
  initial,
  submitLabel,
  onSubmit,
  pending,
  error,
}: {
  open: boolean
  onOpenChange(open: boolean): void
  title: string
  label: string
  secret: boolean
  initial: string
  submitLabel: string
  onSubmit(value: string): void
  pending: boolean
  error: string | null
}): ReactNode {
  const common = useTranslations('common')
  const [value, setValue] = useState(initial)
  const trimmed = value.trim()
  const ok =
    trimmed !== '' && trimmed !== initial && trimmed.length <= (secret ? MAX_KEY : MAX_NAME)
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={title}
      closeLabel={common('close')}
      footer={
        <>
          <Button onClick={() => onOpenChange(false)}>{common('cancel')}</Button>
          <Button
            variant="primary"
            disabled={!ok}
            loading={pending}
            onClick={() => onSubmit(trimmed)}
          >
            {submitLabel}
          </Button>
        </>
      }
    >
      <form
        className="flex flex-col gap-4"
        onSubmit={(event) => {
          event.preventDefault()
          if (ok && !pending) onSubmit(trimmed)
        }}
      >
        <Field label={label}>
          {secret ? (
            <PasswordInput
              value={value}
              maxLength={MAX_KEY}
              autoComplete="off"
              onChange={(event) => setValue(event.target.value)}
            />
          ) : (
            <Input
              value={value}
              maxLength={MAX_NAME}
              autoComplete="off"
              onChange={(event) => setValue(event.target.value)}
            />
          )}
        </Field>
        {error === null ? null : <Flash tone="danger">{error}</Flash>}
      </form>
    </Dialog>
  )
}

function KeyRow({
  workspaceId,
  provider,
  testModel,
  canEdit,
  refresh,
}: {
  workspaceId: string
  provider: Provider
  testModel: string | null
  canEdit: boolean
  refresh: () => void
}): ReactNode {
  const t = useTranslations('aiSettings.keys')
  const locale = useLocale()
  const errorText = useErrorText()
  const refreshAccess = useAiPermissionError()
  const [dialog, setDialog] = useState<'replace' | 'rename' | 'delete' | null>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const change = useMutation({
    mutationFn: (body: Parameters<typeof patchProvider>[2]) =>
      patchProvider(workspaceId, provider.id, body),
    onSuccess: () => setDialog(null),
    onError: refreshAccess,
    onSettled: refresh,
    gcTime: 0,
  })
  const test = useMutation({
    mutationFn: (model: string) => postProviderTest(workspaceId, provider.id, model),
    onError: refreshAccess,
    onSettled: refresh,
  })
  const remove = useMutation({
    mutationFn: () => deleteProvider(workspaceId, provider.id),
    onSuccess: () => setDialog(null),
    onError: refreshAccess,
    onSettled: refresh,
  })
  const status = provider.disabled ? 'off' : provider.status
  const when =
    provider.last_used_at === null
      ? t('neverUsed')
      : t('usedAt', { time: formatRelative(provider.last_used_at, locale) })
  const failure = errorText(change.error) ?? errorText(test.error) ?? errorText(remove.error)

  return (
    <li className="group flex flex-col gap-1 px-4 py-3 hover:bg-hover">
      <div className="flex items-center gap-3">
        <BrandLogo brand={providerBrand(provider.kind)} fallback={provider.name} />
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-body-medium text-weight-medium">{provider.name}</span>
          <span className="truncate text-body-small text-fg-muted">
            {provider.key_hint === '' ? t('keyHidden') : `…${provider.key_hint}`} · {when}
          </span>
        </div>
        <span className="inline-flex shrink-0 items-center gap-2 text-body-small text-fg-default">
          <span
            aria-hidden="true"
            className={`size-2 rounded-full ${status === 'off' ? 'bg-[var(--chart-neutral)]' : STATUS_DOT[provider.status]}`}
          />
          {t(`statuses.${status}`)}
        </span>
        {canEdit ? (
          <Menu>
            <MenuTrigger
              ref={triggerRef}
              aria-label={t('actions', { name: provider.name })}
              className="inline-flex size-8 shrink-0 items-center justify-center rounded-medium text-fg-muted opacity-0 transition-opacity hover:bg-hover hover:text-fg-default focus-visible:opacity-100 group-hover:opacity-100 data-[state=open]:opacity-100"
            >
              <IconKebab />
            </MenuTrigger>
            <MenuContent align="end">
              {testModel === null ? null : (
                <MenuItem onSelect={() => test.mutate(testModel)}>
                  <IconRefresh size={16} />
                  {t('check')}
                </MenuItem>
              )}
              <MenuItem onSelect={() => setDialog('replace')}>
                <IconKey size={16} />
                {t('replace')}
              </MenuItem>
              <MenuItem onSelect={() => setDialog('rename')}>
                <IconPencil size={16} />
                {t('rename')}
              </MenuItem>
              <MenuItem onSelect={() => change.mutate({ disabled: !provider.disabled })}>
                <IconPower size={16} />
                {provider.disabled ? t('turnOn') : t('turnOff')}
              </MenuItem>
              <MenuSeparator />
              <MenuItem className="text-fg-danger" onSelect={() => setDialog('delete')}>
                <IconTrash size={16} />
                {t('delete')}
              </MenuItem>
            </MenuContent>
          </Menu>
        ) : null}
      </div>
      {test.data === undefined ? null : (
        <span
          aria-live="polite"
          className={`pl-11 text-body-small ${test.data.ok ? 'text-fg-success' : 'text-fg-danger'}`}
        >
          {t(`outcomes.${test.data.outcome}`)}
        </span>
      )}
      {failure === null ? null : (
        <span className="pl-11 text-body-small text-fg-danger">{failure}</span>
      )}
      {dialog === 'replace' ? (
        <OneFieldDialog
          open
          onOpenChange={(open) => setDialog(open ? 'replace' : null)}
          title={t('replaceTitle', { name: provider.name })}
          label={t('apiKey')}
          secret
          initial=""
          submitLabel={t('replaceSubmit')}
          pending={change.isPending}
          error={errorText(change.error)}
          onSubmit={(value) => change.mutate({ api_key: value })}
        />
      ) : null}
      {dialog === 'rename' ? (
        <OneFieldDialog
          open
          onOpenChange={(open) => setDialog(open ? 'rename' : null)}
          title={t('renameTitle')}
          label={t('name')}
          secret={false}
          initial={provider.name}
          submitLabel={t('save')}
          pending={change.isPending}
          error={errorText(change.error)}
          onSubmit={(value) => change.mutate({ name: value })}
        />
      ) : null}
      <ConfirmDialog
        open={dialog === 'delete'}
        onOpenChange={(open) => setDialog(open ? 'delete' : null)}
        title={t('deleteTitle', { name: provider.name })}
        description={t('deleteBody')}
        confirmLabel={t('delete')}
        cancelLabel={t('cancel')}
        busy={remove.isPending}
        error={errorText(remove.error)}
        onConfirm={() => remove.mutate()}
      />
    </li>
  )
}

export function KeysSection({
  workspaceId,
  canEdit,
  connecting,
  onConnectingChange,
  onConnected,
  managed,
}: {
  workspaceId: string
  canEdit: boolean
  connecting: boolean
  onConnectingChange(open: boolean): void
  onConnected: (provider: Provider) => void
  managed: ReactNode
}): ReactNode {
  const t = useTranslations('aiSettings.keys')
  const queryClient = useQueryClient()
  const [kind, setKind] = useState<ProviderKind | null>(null)
  const providers = useQuery({
    queryKey: queryKeys.aiProviders(workspaceId),
    queryFn: () => getProviders(workspaceId),
  })
  const chat = useQuery({
    queryKey: queryKeys.aiChatModels(workspaceId),
    queryFn: () => getChatModels(workspaceId),
  })
  const refresh = (): void => {
    for (const queryKey of [
      queryKeys.aiProviders(workspaceId),
      queryKeys.aiChatModels(workspaceId),
      queryKeys.aiRoutes(workspaceId),
      queryKeys.assistant(workspaceId),
    ]) {
      void queryClient.invalidateQueries({ queryKey })
    }
  }
  const items = providers.data?.items
  const testModelOf = (provider: Provider): string | null =>
    chat.data?.items.find((entry) => entry.provider_id === provider.id && entry.model !== null)
      ?.model ?? null

  if (managed !== null) {
    return (
      <AiSection
        id="keys"
        icon={<IconKey size={20} />}
        title={t('title')}
        caption={t('caption')}
        help={t('help')}
        helpLabel={t('helpLabel')}
      >
        {managed}
      </AiSection>
    )
  }

  return (
    <AiSection
      id="keys"
      icon={<IconKey size={20} />}
      title={t('title')}
      caption={t('caption')}
      help={t('help')}
      helpLabel={t('helpLabel')}
      actions={
        canEdit && items !== undefined && items.length > 0 ? (
          <Button size="small" onClick={() => onConnectingChange(true)}>
            <IconPlus />
            {t('add')}
          </Button>
        ) : null
      }
    >
      {providers.isError ? (
        <Flash tone="danger">
          <span>{t('loadError')}</span>
          <Button size="small" onClick={() => void providers.refetch()}>
            {t('retry')}
          </Button>
        </Flash>
      ) : null}
      {items === undefined ? (
        providers.isError ? null : (
          <Skeleton height={96} radius="medium" />
        )
      ) : items.length === 0 ? (
        canEdit ? (
          <div className="flex flex-col gap-3">
            <p className="m-0 text-body-small text-fg-muted">{t('empty')}</p>
            <ProviderTiles
              onPick={(picked) => {
                setKind(picked)
                onConnectingChange(true)
              }}
            />
          </div>
        ) : (
          <p className="m-0 text-body-small text-fg-muted">{t('emptyReadOnly')}</p>
        )
      ) : (
        <AiList label={t('title')}>
          {items.map((provider) => (
            <KeyRow
              key={provider.id}
              workspaceId={workspaceId}
              provider={provider}
              testModel={testModelOf(provider)}
              canEdit={canEdit}
              refresh={refresh}
            />
          ))}
        </AiList>
      )}
      {canEdit ? (
        <ConnectDialog
          workspaceId={workspaceId}
          open={connecting}
          kind={kind}
          onKind={setKind}
          onOpenChange={onConnectingChange}
          providers={items ?? []}
          onConnected={onConnected}
        />
      ) : null}
    </AiSection>
  )
}
