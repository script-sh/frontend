'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useLocale, useTranslations } from 'next-intl'
import { type ReactNode, useState } from 'react'
import { queryKeys } from '@/shared/lib/query/query-keys'
import { BrandLogo } from '@/shared/ui/brand-logo'
import { Button } from '@/shared/ui/button'
import { Flash } from '@/shared/ui/flash'
import {
  IconChevronDown,
  IconCopy,
  IconKebab,
  IconSparkles,
  IconStar,
  IconTrash,
} from '@/shared/ui/icon'
import {
  Menu,
  MenuContent,
  MenuItem,
  MenuLabel,
  MenuSeparator,
  MenuTrigger,
} from '@/shared/ui/menu'
import { Skeleton } from '@/shared/ui/skeleton'
import {
  type Assignment,
  CONFIGURABLE_PURPOSES,
  deleteAssignment,
  getAssignments,
  getRoutes,
  putAssignment,
  type Route,
} from '../api/assignments'
import {
  type ChatModel,
  deleteChatModel,
  getChatModels,
  putDefaultChatModel,
} from '../api/chat-models'
import { getProviders, type Provider } from '../api/providers'
import { modelBrand, prettyModel, providerBrand } from '../model/brands'
import { usd } from '../model/money'
import { AddModelDialog } from './add-model-dialog'
import { AiList, AiSection } from './ai-section'
import { DictationDialog } from './dictation-dialog'
import { useAiPermissionError } from './use-ai-permission-error'
import { useChatModelError } from './use-chat-model-error'

export function useModelName(): (entry: ChatModel) => string {
  const t = useTranslations('aiSettings.models')
  return (entry) =>
    entry.source === 'platform'
      ? t('platform')
      : (entry.label ?? entry.name ?? prettyModel(entry.model ?? ''))
}

function priceLine(
  entry: ChatModel,
  t: ReturnType<typeof useTranslations<'aiSettings.models'>>,
): string {
  if (entry.source === 'platform') return t('included')
  if (entry.input_usd_per_mtok === null || entry.output_usd_per_mtok === null) return t('noPrice')
  return t('price', {
    input: usd(entry.input_usd_per_mtok),
    output: usd(entry.output_usd_per_mtok),
  })
}

function ChatRow({
  workspaceId,
  entry,
  canEdit,
  refresh,
}: {
  workspaceId: string
  entry: ChatModel
  canEdit: boolean
  refresh: () => void
}): ReactNode {
  const t = useTranslations('aiSettings.models')
  const locale = useLocale()
  const nameOf = useModelName()
  const errorOf = useChatModelError()
  const refreshAccess = useAiPermissionError()
  const name = nameOf(entry)
  const makeDefault = useMutation({
    mutationFn: () => putDefaultChatModel(workspaceId, entry.id),
    onError: refreshAccess,
    onSettled: refresh,
  })
  const remove = useMutation({
    mutationFn: () => deleteChatModel(workspaceId, entry.id),
    onError: refreshAccess,
    onSettled: refresh,
  })
  const failure = errorOf(makeDefault.error) ?? errorOf(remove.error)
  const unavailable = !entry.usable && entry.unavailable_reason !== null
  const context =
    entry.context_window === null
      ? null
      : new Intl.NumberFormat(locale, { notation: 'compact' }).format(entry.context_window)
  const via = entry.source === 'platform' ? null : (entry.provider_name ?? null)

  return (
    <li className="group flex flex-col gap-1 px-4 py-3 hover:bg-hover">
      <div className="flex items-center gap-3">
        <BrandLogo
          brand={
            entry.source === 'platform' ? 'scriptsh' : modelBrand(entry.model, entry.provider_kind)
          }
          fallback={name}
        />
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="flex flex-wrap items-center gap-x-2">
            <span
              className={
                unavailable
                  ? 'text-body-medium text-weight-medium text-fg-muted'
                  : 'text-body-medium text-weight-medium'
              }
            >
              {name}
            </span>
            {entry.is_default ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-accent-muted px-2 py-0.5 text-body-small text-fg-accent">
                {t('default')}
              </span>
            ) : null}
          </span>
          <span className="truncate text-body-small text-fg-muted">
            {[
              via === null ? null : t('via', { name: via }),
              context === null ? null : t('context', { tokens: context }),
            ]
              .filter((part) => part !== null)
              .join(' · ')}
          </span>
        </div>
        <span className="hidden shrink-0 text-right text-body-small text-fg-muted tabular-nums sm:block">
          {priceLine(entry, t)}
        </span>
        {canEdit ? (
          <Menu>
            <MenuTrigger
              aria-label={t('actions', { name })}
              className="inline-flex size-8 shrink-0 items-center justify-center rounded-medium text-fg-muted opacity-0 transition-opacity hover:bg-hover hover:text-fg-default focus-visible:opacity-100 group-hover:opacity-100 data-[state=open]:opacity-100"
            >
              <IconKebab />
            </MenuTrigger>
            <MenuContent align="end">
              {entry.is_default ? null : (
                <MenuItem onSelect={() => makeDefault.mutate()}>
                  <IconStar size={16} />
                  {t('makeDefault')}
                </MenuItem>
              )}
              {entry.model === null ? null : (
                <MenuItem onSelect={() => void navigator.clipboard.writeText(entry.model ?? '')}>
                  <IconCopy size={16} />
                  {t('copyId')}
                </MenuItem>
              )}
              <MenuSeparator />
              <MenuItem
                disabled={entry.is_default}
                className="text-fg-danger"
                onSelect={() => remove.mutate()}
              >
                <IconTrash size={16} />
                {entry.is_default ? t('removeDefaultFirst') : t('remove')}
              </MenuItem>
            </MenuContent>
          </Menu>
        ) : null}
      </div>
      {entry.unavailable_reason !== null && unavailable ? (
        <span className="pl-11 text-body-small text-fg-attention">
          {t(`reasons.${entry.unavailable_reason}`)}
        </span>
      ) : null}
      {failure === null ? null : (
        <span className="pl-11 text-body-small text-fg-danger">{failure}</span>
      )}
    </li>
  )
}

function JobRow({
  workspaceId,
  purpose,
  route,
  assignment,
  chatModels,
  providers,
  canEdit,
  refresh,
}: {
  workspaceId: string
  purpose: (typeof CONFIGURABLE_PURPOSES)[number]
  route: Route | undefined
  assignment: Assignment | undefined
  chatModels: readonly ChatModel[]
  providers: readonly Provider[]
  canEdit: boolean
  refresh: () => void
}): ReactNode {
  const t = useTranslations('aiSettings.models')
  const errorOf = useChatModelError()
  const refreshAccess = useAiPermissionError()
  const [dictating, setDictating] = useState(false)
  const dictation = purpose === 'transcribe'
  const choose = useMutation({
    mutationFn: (entry: ChatModel) =>
      putAssignment(workspaceId, purpose, {
        provider_id: entry.provider_id ?? '',
        model: entry.model ?? '',
      }),
    onError: refreshAccess,
    onSettled: refresh,
  })
  const reset = useMutation({
    mutationFn: () => deleteAssignment(workspaceId, purpose),
    onError: refreshAccess,
    onSettled: refresh,
  })
  const own = chatModels.filter(
    (entry) => entry.source === 'workspace' && entry.provider_id !== null && entry.usable,
  )
  const hasKey = providers.some((provider) => !provider.disabled)
  const options = dictation ? [] : own
  const current =
    route === undefined || route.source === 'none' ? t('off') : prettyModel(route.model ?? '')
  const source =
    route === undefined || route.source === 'platform'
      ? t('scriptsh')
      : (route.provider_name ?? providerBrand(route.provider_kind) ?? '')
  const failure = errorOf(choose.error) ?? errorOf(reset.error)
  const pending = choose.isPending || reset.isPending

  return (
    <li className="flex flex-col gap-1 px-4 py-3">
      <div className="flex items-center gap-3">
        <span className="flex w-60 shrink-0 flex-col">
          <span className="text-body-medium text-weight-medium">
            {t(`helpers.${purpose}.name`)}
          </span>
          <span className="text-body-small text-fg-muted">{t(`helpers.${purpose}.does`)}</span>
        </span>
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <span className="truncate text-body-medium">{current}</span>
          <span className="truncate text-body-small text-fg-muted">· {source}</span>
          {route !== undefined && route.source === 'workspace' && !route.usable ? (
            <span className="shrink-0 text-body-small text-fg-attention">{t('notWorking')}</span>
          ) : null}
        </div>
        {canEdit && hasKey ? (
          <Menu>
            <MenuTrigger asChild>
              <Button size="small" loading={pending}>
                {t('change')}
                <IconChevronDown size={14} />
              </Button>
            </MenuTrigger>
            <MenuContent align="end" className="min-w-72">
              <MenuItem onSelect={() => reset.mutate()}>
                <span className="flex-1">{t('scriptshDefault')}</span>
                {assignment === undefined ? <span className="text-fg-accent">✓</span> : null}
              </MenuItem>
              {options.length > 0 ? <MenuSeparator /> : null}
              {options.length > 0 ? <MenuLabel>{t('yourModels')}</MenuLabel> : null}
              {options.map((entry) => (
                <MenuItem key={entry.id} onSelect={() => choose.mutate(entry)}>
                  <span className="flex-1 truncate">{prettyModel(entry.model ?? '')}</span>
                  {assignment?.provider_id === entry.provider_id &&
                  assignment.model === entry.model ? (
                    <span className="text-fg-accent">✓</span>
                  ) : null}
                </MenuItem>
              ))}
              {dictation ? (
                <MenuItem onSelect={() => setDictating(true)}>
                  <IconSparkles size={16} />
                  {t('chooseDictation')}
                </MenuItem>
              ) : null}
            </MenuContent>
          </Menu>
        ) : null}
      </div>
      {failure === null ? null : <span className="text-body-small text-fg-danger">{failure}</span>}
      {dictation ? (
        <DictationDialog
          open={dictating}
          onOpenChange={setDictating}
          workspaceId={workspaceId}
          providers={providers}
          assignment={assignment}
          refresh={refresh}
        />
      ) : null}
    </li>
  )
}

export type AddState = { open: boolean; source: string; nonce: number }

export function ModelsSection({
  workspaceId,
  canEdit,
  adding,
  onAdd,
  onAddingChange,
  onConnectKey,
}: {
  workspaceId: string
  canEdit: boolean
  adding: AddState
  onAdd: () => void
  onAddingChange: (open: boolean) => void
  onConnectKey: (() => void) | null
}): ReactNode {
  const t = useTranslations('aiSettings.models')
  const queryClient = useQueryClient()
  const chat = useQuery({
    queryKey: queryKeys.aiChatModels(workspaceId),
    queryFn: () => getChatModels(workspaceId),
  })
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
  const refresh = (): void => {
    for (const queryKey of [
      queryKeys.aiChatModels(workspaceId),
      queryKeys.assistant(workspaceId),
      queryKeys.aiRoutes(workspaceId),
      queryKeys.aiAssignments(workspaceId),
      queryKeys.generationAll,
    ]) {
      void queryClient.invalidateQueries({ queryKey })
    }
  }
  const items = chat.data?.items
  const providerItems = providers.data?.items ?? []
  const failed = chat.isError || assignments.isError || routes.isError

  return (
    <AiSection
      id="models"
      icon={<IconSparkles size={20} />}
      title={t('title')}
      caption={t('caption')}
      help={t('help')}
      helpLabel={t('helpLabel')}
      actions={
        canEdit ? (
          <Button variant="primary" size="small" onClick={onAdd}>
            {t('add')}
          </Button>
        ) : null
      }
    >
      {failed ? (
        <Flash tone="danger">
          <span>{t('loadError')}</span>
          <Button size="small" onClick={refresh}>
            {t('retry')}
          </Button>
        </Flash>
      ) : null}
      {items === undefined ? (
        <Skeleton height={168} radius="medium" />
      ) : (
        <div className="flex flex-col gap-6">
          <div className="flex flex-col gap-2">
            <h3 className="m-0 text-body-medium text-weight-semibold">{t('chat')}</h3>
            <AiList label={t('chat')}>
              {items.length === 0 ? (
                <li className="flex items-center justify-between gap-3 px-4 py-4">
                  <span className="text-body-small text-fg-attention">{t('empty')}</span>
                  {canEdit ? (
                    <Button size="small" onClick={onAdd}>
                      {t('add')}
                    </Button>
                  ) : null}
                </li>
              ) : (
                items.map((entry) => (
                  <ChatRow
                    key={entry.id}
                    workspaceId={workspaceId}
                    entry={entry}
                    canEdit={canEdit}
                    refresh={refresh}
                  />
                ))
              )}
            </AiList>
          </div>
          <div className="flex flex-col gap-2">
            <h3 className="m-0 text-body-medium text-weight-semibold">{t('helpersGroup')}</h3>
            <AiList label={t('helpersGroup')}>
              {CONFIGURABLE_PURPOSES.map((purpose) => (
                <JobRow
                  key={purpose}
                  workspaceId={workspaceId}
                  purpose={purpose}
                  route={routes.data?.items.find((item) => item.purpose === purpose)}
                  assignment={assignments.data?.items.find((item) => item.purpose === purpose)}
                  chatModels={items}
                  providers={providerItems}
                  canEdit={canEdit}
                  refresh={refresh}
                />
              ))}
            </AiList>
          </div>
        </div>
      )}
      {canEdit && items !== undefined ? (
        <AddModelDialog
          key={adding.nonce}
          open={adding.open}
          initialSource={adding.source}
          onOpenChange={onAddingChange}
          workspaceId={workspaceId}
          allowed={items}
          providers={providerItems.filter((provider) => !provider.disabled)}
          refresh={refresh}
          onConnectKey={
            onConnectKey === null
              ? null
              : () => {
                  onAddingChange(false)
                  onConnectKey()
                }
          }
        />
      ) : null}
    </AiSection>
  )
}
