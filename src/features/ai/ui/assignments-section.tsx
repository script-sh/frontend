'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { type FormEvent, type ReactNode, useState } from 'react'
import { useAssistantState } from '@/features/assistant'
import { translateKey } from '@/shared/i18n/translate-key'
import { errorCopyKey } from '@/shared/lib/errors/error-copy'
import { ApiError } from '@/shared/lib/http/api-error'
import { normalizeThrown } from '@/shared/lib/http/normalize-error'
import { queryKeys } from '@/shared/lib/query/query-keys'
import { Button } from '@/shared/ui/button'
import { Field } from '@/shared/ui/field'
import { Flash } from '@/shared/ui/flash'
import { Input } from '@/shared/ui/input'
import { Select } from '@/shared/ui/select'
import {
  type Assignment,
  CONFIGURABLE_PURPOSES,
  deleteAssignment,
  getAssignments,
  getRoutes,
  type NewAssignment,
  type Purpose,
  putAssignment,
  type Route,
  TRANSCRIBING_KINDS,
} from '../api/assignments'
import { getProviders, type Provider } from '../api/providers'
import {
  assignmentRequest,
  DEFAULT_TOKENS,
  failedOutcome,
  MAX_TOKENS,
  MIN_TOKENS,
  transcriptionRequest,
} from '../model/assignment-request'
import { MAX_MODEL } from '../model/provider-request'

const SECTION =
  'flex flex-col gap-4 rounded-large border border-border-default bg-default p-5 shadow-[var(--shadow-resting-medium)] sm:p-6'

const OWN_CODES = new Set([
  'ai_provider_is_disabled',
  'ai_provider_not_found',
  'ai_providers_disabled',
  'ai_test_rate_limited',
  'ai_budget_needs_cost',
])

function useFailureText(): (cause: unknown) => string | null {
  const t = useTranslations('ai')
  const root = useTranslations()
  return (cause) => {
    if (cause === null) return null
    const error = ApiError.is(cause) ? cause : normalizeThrown(cause)
    if (error.code === 'ai_test_failed') {
      const outcome = failedOutcome(error.fields)
      return t('assignments.testFailed', {
        outcome: outcome === null ? error.message : t(`providers.outcomes.${outcome}`),
      })
    }
    return OWN_CODES.has(error.code)
      ? error.message
      : translateKey(root, errorCopyKey(error, 'generic'))
  }
}

function RouteLine({
  route,
  platformAgent,
}: {
  route: Route | undefined
  platformAgent: boolean
}): ReactNode {
  const t = useTranslations('ai.assignments')
  if (platformAgent) {
    return <p className="m-0 text-body-small text-fg-muted">{t('sources.platformAgent')}</p>
  }
  if (route === undefined) return null
  return (
    <p className="m-0 text-body-small text-fg-muted">
      {route.source === 'workspace'
        ? t('sources.workspace', {
            provider: route.provider_name ?? '',
            model: route.model ?? '',
          })
        : route.source === 'platform'
          ? t('sources.platform', { model: route.model ?? '' })
          : t('sources.none')}
    </p>
  )
}

function PurposeRow({
  workspaceId,
  purpose,
  assignment,
  route,
  providers,
  platformAgent,
  refresh,
}: {
  workspaceId: string
  purpose: Purpose
  assignment: Assignment | undefined
  route: Route | undefined
  providers: readonly Provider[]
  platformAgent: boolean
  refresh: () => void
}): ReactNode {
  const t = useTranslations('ai.assignments')
  const failureText = useFailureText()
  const dictation = purpose === 'transcribe'
  const enabled = providers.filter(
    (provider) => !provider.disabled && (!dictation || TRANSCRIBING_KINDS.includes(provider.kind)),
  )
  const [usdPerMinute, setUsdPerMinute] = useState(assignment?.usd_per_minute ?? '')
  const [providerId, setProviderId] = useState(assignment?.provider_id ?? enabled[0]?.id ?? '')
  const [model, setModel] = useState(assignment?.model ?? '')
  const [tokens, setTokens] = useState(String(assignment?.max_output_tokens ?? DEFAULT_TOKENS))
  const [inputPrice, setInputPrice] = useState(assignment?.input_usd_per_mtok ?? '')
  const [outputPrice, setOutputPrice] = useState(assignment?.output_usd_per_mtok ?? '')
  const save = useMutation({
    mutationFn: (body: NewAssignment) => putAssignment(workspaceId, purpose, body),
    onSettled: refresh,
  })
  const remove = useMutation({
    mutationFn: () => deleteAssignment(workspaceId, purpose),
    onSettled: refresh,
  })
  const chosen = enabled.some((provider) => provider.id === providerId)
    ? providerId
    : (enabled[0]?.id ?? '')
  const request = dictation
    ? transcriptionRequest(chosen, model, usdPerMinute)
    : assignmentRequest(chosen, model, tokens, inputPrice, outputPrice)
  const submit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault()
    if (request !== null) save.mutate(request)
  }
  const failure = failureText(save.error) ?? failureText(remove.error)

  return (
    <li className="flex flex-col gap-3 px-4 py-3">
      <div className="flex flex-col gap-0.5">
        <span className="text-body-medium text-weight-medium">{t(`purposes.${purpose}`)}</span>
        <RouteLine route={route} platformAgent={platformAgent} />
        {route !== undefined && route.source === 'workspace' && !route.usable ? (
          <p className="m-0 text-body-small text-fg-danger">{t('notUsable')}</p>
        ) : null}
      </div>
      {dictation && enabled.length === 0 ? (
        <p className="m-0 text-body-small text-fg-subtle">{t('dictation.noProvider')}</p>
      ) : null}
      {enabled.length === 0 ? null : (
        <form onSubmit={submit} className="flex flex-wrap items-start gap-2">
          <div className="w-44">
            <Field label={t('provider')}>
              <Select
                value={chosen}
                options={enabled.map((provider) => ({
                  value: provider.id,
                  label: provider.name,
                }))}
                onChange={(event) => setProviderId(event.target.value)}
              />
            </Field>
          </div>
          <div className="min-w-48 flex-1">
            <Field label={t('model')}>
              <Input
                value={model}
                maxLength={MAX_MODEL}
                placeholder={dictation ? t('dictation.modelPlaceholder') : undefined}
                monospace
                autoComplete="off"
                spellCheck={false}
                onChange={(event) => setModel(event.target.value)}
              />
            </Field>
          </div>
          {dictation ? (
            <div className="w-full">
              <Field label={t('dictation.price')} description={t('dictation.priceHint')}>
                <Input
                  inputMode="decimal"
                  value={usdPerMinute}
                  autoComplete="off"
                  onChange={(event) => setUsdPerMinute(event.target.value)}
                />
              </Field>
            </div>
          ) : (
            <>
              <div className="w-32">
                <Field label={t('tokens')}>
                  <Input
                    type="number"
                    value={tokens}
                    min={MIN_TOKENS}
                    max={MAX_TOKENS}
                    onChange={(event) => setTokens(event.target.value)}
                  />
                </Field>
              </div>
              <div className="grid w-full gap-2 sm:grid-cols-2">
                <Field label={t('inputPrice')} description={t('priceHint')}>
                  <Input
                    inputMode="decimal"
                    value={inputPrice}
                    autoComplete="off"
                    onChange={(event) => setInputPrice(event.target.value)}
                  />
                </Field>
                <Field label={t('outputPrice')}>
                  <Input
                    inputMode="decimal"
                    value={outputPrice}
                    autoComplete="off"
                    onChange={(event) => setOutputPrice(event.target.value)}
                  />
                </Field>
              </div>
            </>
          )}
          {dictation ? (
            <p className="m-0 w-full text-body-small text-fg-muted">{t('dictation.privacy')}</p>
          ) : null}
          <div className="w-full">
            <Button type="submit" loading={save.isPending} disabled={request === null}>
              {t('save')}
            </Button>
          </div>
        </form>
      )}
      {assignment === undefined ? null : (
        <div>
          <Button variant="invisible" loading={remove.isPending} onClick={() => remove.mutate()}>
            {t('usePlatform')}
          </Button>
        </div>
      )}
      {failure === null ? null : <Flash tone="danger">{failure}</Flash>}
    </li>
  )
}

export function AssignmentsSection({ workspaceId }: { workspaceId: string }): ReactNode {
  const t = useTranslations('ai.assignments')
  const queryClient = useQueryClient()
  const assignments = useQuery({
    queryKey: queryKeys.aiAssignments(workspaceId),
    queryFn: () => getAssignments(workspaceId),
  })
  const routes = useQuery({
    queryKey: queryKeys.aiRoutes(workspaceId),
    queryFn: () => getRoutes(workspaceId),
  })
  const providers = useQuery({
    queryKey: queryKeys.aiProviders(workspaceId),
    queryFn: () => getProviders(workspaceId),
  })
  const assistant = useAssistantState(workspaceId)
  const refresh = (): void => {
    for (const queryKey of [
      queryKeys.assistant(workspaceId),
      queryKeys.aiAssignments(workspaceId),
      queryKeys.aiRoutes(workspaceId),
      queryKeys.aiProviders(workspaceId),
      queryKeys.generationAll,
    ]) {
      void queryClient.invalidateQueries({ queryKey })
    }
  }
  const items = providers.data?.items
  const ready = assignments.data !== undefined && items !== undefined

  return (
    <section className={SECTION}>
      <div className="flex flex-col gap-1">
        <h2 className="m-0 text-title-small">{t('section')}</h2>
        <p className="m-0 text-body-small text-fg-muted">{t('intro')}</p>
      </div>
      {ready && items.every((provider) => provider.disabled) ? (
        <p className="m-0 text-body-small text-fg-subtle">{t('noProviders')}</p>
      ) : null}
      {ready ? (
        <ul className="m-0 flex list-none flex-col divide-y divide-[var(--borderColor-muted)] rounded-medium border border-border-default p-0">
          {CONFIGURABLE_PURPOSES.map((purpose) => {
            const assignment = assignments.data.items.find((item) => item.purpose === purpose)
            return (
              <PurposeRow
                key={`${purpose}:${assignment?.updated_at ?? 'none'}`}
                workspaceId={workspaceId}
                purpose={purpose}
                assignment={assignment}
                route={routes.data?.items.find((item) => item.purpose === purpose)}
                providers={items}
                platformAgent={
                  purpose === 'agent' &&
                  assignment === undefined &&
                  assistant.data?.source === 'platform'
                }
                refresh={refresh}
              />
            )
          })}
        </ul>
      ) : null}
    </section>
  )
}
