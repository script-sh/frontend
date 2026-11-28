'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useLocale, useTranslations } from 'next-intl'
import { type FormEvent, type ReactNode, useState } from 'react'
import { translateKey } from '@/shared/i18n/translate-key'
import { errorCopyKey } from '@/shared/lib/errors/error-copy'
import { formatRelative } from '@/shared/lib/format/date'
import { ApiError } from '@/shared/lib/http/api-error'
import { normalizeThrown } from '@/shared/lib/http/normalize-error'
import { queryKeys } from '@/shared/lib/query/query-keys'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { Field } from '@/shared/ui/field'
import { Flash } from '@/shared/ui/flash'
import { IconTrash } from '@/shared/ui/icon'
import { Input } from '@/shared/ui/input'
import { Select } from '@/shared/ui/select'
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
  type TestResult,
} from '../api/providers'
import {
  MAX_BASE_URL,
  MAX_KEY,
  MAX_MODEL,
  MAX_NAME,
  providerRequest,
  testModel,
} from '../model/provider-request'

const SECTION =
  'flex flex-col gap-4 rounded-large border border-border-default bg-default p-5 shadow-[var(--shadow-resting-medium)] sm:p-6'

const STATUS_TONE: Record<ProviderStatus, 'success' | 'attention' | 'danger' | 'neutral'> = {
  ok: 'success',
  unfunded: 'attention',
  invalid: 'danger',
  down: 'attention',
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

function asApiError(cause: unknown): ApiError | null {
  if (cause === null) return null
  return ApiError.is(cause) ? cause : normalizeThrown(cause)
}

function useErrorText(): (cause: unknown) => string | undefined {
  const root = useTranslations()
  return (cause) => {
    const error = asApiError(cause)
    if (error === null) return undefined
    return OWN_CODES.has(error.code)
      ? error.message
      : translateKey(root, errorCopyKey(error, 'generic'))
  }
}

function Outcome({ result }: { result: TestResult }): ReactNode {
  const t = useTranslations('ai.providers')
  return (
    <div className="flex flex-col gap-1 text-body-small" aria-live="polite">
      <span className={result.ok ? 'text-fg-success' : 'text-fg-danger'}>
        {t(`outcomes.${result.outcome}`)} · {t('latency', { ms: result.latency_ms })}
      </span>
      {result.reply === null ? null : (
        <span className="text-fg-muted">
          {t('reply')} <span className="whitespace-pre-wrap break-words">{result.reply}</span>
        </span>
      )}
      {result.balance_usd === null ? null : (
        <span className="text-fg-muted">{t('balance', { amount: result.balance_usd })}</span>
      )}
    </div>
  )
}

function ProviderRow({
  workspaceId,
  provider,
  refresh,
}: {
  workspaceId: string
  provider: Provider
  refresh: () => void
}): ReactNode {
  const t = useTranslations('ai.providers')
  const locale = useLocale()
  const errorText = useErrorText()
  const [model, setModel] = useState('')
  const [key, setKey] = useState('')
  const [replacing, setReplacing] = useState(false)
  const [baseUrl, setBaseUrl] = useState(provider.base_url ?? '')
  const test = useMutation({
    mutationFn: (chosen: string) => postProviderTest(workspaceId, provider.id, chosen),
    onSettled: refresh,
  })
  const change = useMutation({
    mutationFn: (body: Parameters<typeof patchProvider>[2]) =>
      patchProvider(workspaceId, provider.id, body),
    onSuccess: () => {
      setKey('')
      setReplacing(false)
    },
    onSettled: refresh,
  })
  const remove = useMutation({
    mutationFn: () => deleteProvider(workspaceId, provider.id),
    onSettled: refresh,
  })
  const chosen = testModel(model)
  const newKey = key.trim()
  const editsAddress = provider.kind === 'openai_compatible'
  const newBaseUrl = baseUrl.trim()
  const addressChanged = editsAddress && newBaseUrl !== (provider.base_url ?? '')
  const addressValid =
    !addressChanged || (newBaseUrl.startsWith('https://') && newBaseUrl.length <= MAX_BASE_URL)
  const runTest = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault()
    if (chosen !== null) test.mutate(chosen)
  }
  const saveKey = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault()
    if (newKey === '' || /\s/.test(newKey) || !addressValid) return
    change.mutate(addressChanged ? { api_key: newKey, base_url: newBaseUrl } : { api_key: newKey })
  }

  return (
    <li className="flex flex-col gap-3 px-4 py-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-body-medium text-weight-medium">{provider.name}</span>
        <Badge>{t(`kinds.${provider.kind}`)}</Badge>
        <Badge tone={STATUS_TONE[provider.status]}>{t(`statuses.${provider.status}`)}</Badge>
        {provider.disabled ? <Badge tone="neutral">{t('disabled')}</Badge> : null}
        <span className="ml-auto flex items-center gap-1">
          <Button
            size="small"
            loading={change.isPending && change.variables?.disabled !== undefined}
            onClick={() => change.mutate({ disabled: !provider.disabled })}
          >
            {provider.disabled ? t('enable') : t('disable')}
          </Button>
          <Button
            variant="invisible"
            size="small"
            aria-label={t('remove', { name: provider.name })}
            loading={remove.isPending}
            onClick={() => remove.mutate()}
          >
            <IconTrash />
          </Button>
        </span>
      </div>
      <p className="m-0 text-body-small text-fg-muted">
        {[
          provider.base_url,
          provider.key_hint === '' ? t('keyHidden') : t('keyEnds', { hint: provider.key_hint }),
          provider.last_tested_at === null
            ? t('neverTested')
            : t('tested', { time: formatRelative(provider.last_tested_at, locale) }),
        ]
          .filter((part): part is string => part !== null)
          .join(' · ')}
      </p>
      <form onSubmit={runTest} className="flex flex-wrap items-end gap-2">
        <div className="min-w-0 flex-1">
          <Field label={t('model')} description={t('modelHint')}>
            <Input
              value={model}
              maxLength={MAX_MODEL}
              monospace
              autoComplete="off"
              spellCheck={false}
              placeholder={
                provider.kind === 'anthropic' ? 'claude-sonnet-4-5' : 'openai/gpt-4o-mini'
              }
              onChange={(event) => setModel(event.target.value)}
            />
          </Field>
        </div>
        <Button type="submit" loading={test.isPending} disabled={chosen === null}>
          {t('test')}
        </Button>
      </form>
      {test.data === undefined ? null : <Outcome result={test.data} />}
      {test.error === null ? null : <Flash tone="danger">{errorText(test.error)}</Flash>}
      {remove.error === null ? null : <Flash tone="danger">{errorText(remove.error)}</Flash>}
      {replacing ? (
        <form onSubmit={saveKey} className="flex flex-wrap items-end gap-2">
          {editsAddress ? (
            <div className="min-w-0 basis-full">
              <Field
                label={t('baseUrl')}
                description={addressChanged ? t('addressChangeNeedsKey') : t('baseUrlHint')}
              >
                <Input
                  value={baseUrl}
                  maxLength={MAX_BASE_URL}
                  monospace
                  autoComplete="off"
                  spellCheck={false}
                  onChange={(event) => setBaseUrl(event.target.value)}
                />
              </Field>
            </div>
          ) : null}
          <div className="min-w-0 flex-1">
            <Field label={t('newKey')} required={addressChanged} error={errorText(change.error)}>
              <Input
                type="password"
                value={key}
                maxLength={MAX_KEY}
                autoComplete="off"
                onChange={(event) => setKey(event.target.value)}
              />
            </Field>
          </div>
          <Button
            type="submit"
            loading={change.isPending}
            disabled={newKey === '' || !addressValid}
          >
            {t('saveKey')}
          </Button>
          <Button
            variant="invisible"
            onClick={() => {
              setReplacing(false)
              setBaseUrl(provider.base_url ?? '')
            }}
          >
            {t('cancel')}
          </Button>
        </form>
      ) : (
        <div>
          <Button size="small" variant="invisible" onClick={() => setReplacing(true)}>
            {editsAddress ? t('changeConnection') : t('replaceKey')}
          </Button>
        </div>
      )}
    </li>
  )
}

export function ProvidersSection({
  workspaceId,
  children,
}: {
  workspaceId: string
  children?: ReactNode
}): ReactNode {
  const t = useTranslations('ai.providers')
  const root = useTranslations()
  const errorText = useErrorText()
  const queryClient = useQueryClient()
  const providers = useQuery({
    queryKey: queryKeys.aiProviders(workspaceId),
    queryFn: () => getProviders(workspaceId),
  })
  const refresh = (): void => {
    void queryClient.invalidateQueries({ queryKey: queryKeys.aiProviders(workspaceId) })
    void queryClient.invalidateQueries({ queryKey: queryKeys.aiRoutes(workspaceId) })
    void queryClient.invalidateQueries({ queryKey: queryKeys.generationAll })
  }
  const [kind, setKind] = useState<ProviderKind>('openrouter')
  const [name, setName] = useState('')
  const [key, setKey] = useState('')
  const [baseUrl, setBaseUrl] = useState('')
  const [adding, setAdding] = useState(false)
  const add = useMutation({
    mutationFn: (body: Parameters<typeof postProvider>[1]) => postProvider(workspaceId, body),
    gcTime: 0,
    onSuccess: () => {
      setName('')
      setKey('')
      setBaseUrl('')
      setAdding(false)
      refresh()
    },
  })
  const request = providerRequest(kind, name, key, baseUrl)
  const submit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault()
    if (request !== null) add.mutate(request)
  }

  return (
    <section className={SECTION}>
      <div className="flex flex-col gap-1">
        <h2 className="m-0 text-title-small">{t('section')}</h2>
        <p className="m-0 text-body-small text-fg-muted">{t('intro')}</p>
      </div>

      {providers.error !== null ? (
        <Flash tone="danger">{errorText(providers.error)}</Flash>
      ) : providers.data === undefined || providers.data.items.length === 0 ? (
        <div className="flex flex-col gap-1">
          <p className="m-0 text-body-small text-fg-default">{t('empty')}</p>
          <p className="m-0 text-body-small text-fg-muted">{t('emptyHint')}</p>
        </div>
      ) : (
        <ul className="m-0 flex list-none flex-col divide-y divide-[var(--borderColor-muted)] rounded-medium border border-border-default p-0">
          {providers.data.items.map((provider) => (
            <ProviderRow
              key={provider.id}
              workspaceId={workspaceId}
              provider={provider}
              refresh={refresh}
            />
          ))}
        </ul>
      )}

      {adding ? null : (
        <div>
          <Button onClick={() => setAdding(true)}>{t('add')}</Button>
        </div>
      )}

      {adding ? (
        <form onSubmit={submit} className="flex flex-col gap-3">
          <h3 className="m-0 text-body-medium text-weight-medium">{t('add')}</h3>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label={t('kind')}>
              <Select
                size="large"
                value={kind}
                options={PROVIDER_KINDS.map((value) => ({ value, label: t(`kinds.${value}`) }))}
                onChange={(event) =>
                  setKind(
                    PROVIDER_KINDS.find((value) => value === event.target.value) ?? 'openrouter',
                  )
                }
              />
            </Field>
            <Field label={t('name')}>
              <Input
                value={name}
                maxLength={MAX_NAME}
                autoComplete="off"
                onChange={(event) => setName(event.target.value)}
              />
            </Field>
          </div>
          <Field label={t('key')}>
            <Input
              type="password"
              value={key}
              maxLength={MAX_KEY}
              autoComplete="off"
              onChange={(event) => setKey(event.target.value)}
            />
          </Field>
          {kind === 'openai_compatible' ? (
            <Field label={t('baseUrl')} description={t('baseUrlHint')}>
              <Input
                value={baseUrl}
                maxLength={MAX_BASE_URL}
                monospace
                autoComplete="off"
                spellCheck={false}
                placeholder="https://llm.example.com/v1"
                onChange={(event) => setBaseUrl(event.target.value)}
              />
            </Field>
          ) : null}
          {add.error === null ? null : <Flash tone="danger">{errorText(add.error)}</Flash>}
          <div className="flex gap-2">
            <Button
              type="submit"
              variant="primary"
              loading={add.isPending}
              disabled={request === null}
            >
              {t('addButton')}
            </Button>
            <Button variant="invisible" onClick={() => setAdding(false)}>
              {root('common.cancel')}
            </Button>
          </div>
        </form>
      ) : null}

      {children}
    </section>
  )
}
