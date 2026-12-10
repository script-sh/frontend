'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { type ReactNode, useState } from 'react'
import { queryKeys } from '@/shared/lib/query/query-keys'
import { Button } from '@/shared/ui/button'
import { Flash } from '@/shared/ui/flash'
import { IconPlus, IconStar, IconTrash } from '@/shared/ui/icon'
import {
  type ChatModel,
  deleteChatModel,
  getChatModels,
  putDefaultChatModel,
} from '../api/chat-models'
import { getProviders } from '../api/providers'
import { ChatModelFacts } from './chat-model-facts'
import { ModelBrowser } from './model-browser'
import { useChatModelError } from './use-chat-model-error'

export function useChatModelName(): (entry: ChatModel) => string {
  const t = useTranslations('ai.chatModels')
  return (entry) =>
    entry.label ?? entry.name ?? entry.model ?? (entry.source === 'platform' ? t('platform') : '')
}

function AllowedRow({
  workspaceId,
  entry,
  refresh,
}: {
  workspaceId: string
  entry: ChatModel
  refresh: () => void
}): ReactNode {
  const t = useTranslations('ai.chatModels')
  const nameOf = useChatModelName()
  const errorOf = useChatModelError()
  const name = nameOf(entry)
  const makeDefault = useMutation({
    mutationFn: () => putDefaultChatModel(workspaceId, entry.id),
    onSettled: refresh,
  })
  const remove = useMutation({
    mutationFn: () => deleteChatModel(workspaceId, entry.id),
    onSettled: refresh,
  })
  const failure = errorOf(makeDefault.error) ?? errorOf(remove.error)
  const levels = entry.efforts.map((effort) => t(`levels.${effort}`)).join(', ')

  return (
    <li className="flex flex-col gap-2 px-4 py-3">
      <div className="flex items-start gap-3">
        <Button
          variant="invisible"
          size="small"
          aria-label={t('makeDefault', { name })}
          aria-pressed={entry.is_default}
          disabled={entry.is_default}
          loading={makeDefault.isPending}
          onClick={() => makeDefault.mutate()}
          className={entry.is_default ? 'text-fg-attention' : 'text-fg-subtle'}
        >
          <IconStar fill={entry.is_default ? 'currentColor' : 'none'} />
        </Button>
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="flex flex-wrap items-baseline gap-x-2">
            <span className="text-body-medium text-weight-medium">{name}</span>
            {entry.source === 'platform' ? null : (
              <span className="text-body-small text-fg-muted">{entry.provider_name ?? ''}</span>
            )}
            {entry.is_default ? (
              <span className="text-body-small text-fg-muted">{t('default')}</span>
            ) : null}
          </span>
          <ChatModelFacts
            contextWindow={entry.context_window}
            input={entry.input_usd_per_mtok}
            output={entry.output_usd_per_mtok}
            priced={entry.price_known || entry.source === 'platform'}
            extra={entry.efforts.length === 0 ? [] : [t('efforts', { levels })]}
          />
          {entry.source === 'platform' ? (
            <span className="text-body-small text-fg-muted">{t('platformNote')}</span>
          ) : null}
          {entry.usable || entry.unavailable_reason === null ? null : (
            <span className="text-body-small text-fg-attention">
              {t(`reasons.${entry.unavailable_reason}`)}
            </span>
          )}
        </div>
        {entry.is_default ? null : (
          <Button
            variant="invisible"
            size="small"
            aria-label={t('remove', { name })}
            loading={remove.isPending}
            onClick={() => remove.mutate()}
          >
            <IconTrash />
          </Button>
        )}
      </div>
      {failure === null ? null : <Flash tone="danger">{failure}</Flash>}
    </li>
  )
}

export function ChatModelsSection({ workspaceId }: { workspaceId: string }): ReactNode {
  const t = useTranslations('ai.chatModels')
  const queryClient = useQueryClient()
  const [browsing, setBrowsing] = useState(false)
  const allowed = useQuery({
    queryKey: queryKeys.aiChatModels(workspaceId),
    queryFn: () => getChatModels(workspaceId),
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
    ]) {
      void queryClient.invalidateQueries({ queryKey })
    }
  }
  const items = allowed.data?.items

  return (
    <section
      aria-labelledby="chat-models-heading"
      className="flex flex-col gap-3 border-border-muted border-t pt-4"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h3 id="chat-models-heading" className="m-0 text-body-medium text-weight-medium">
            {t('section')}
          </h3>
          <p className="m-0 text-body-small text-fg-muted">{t('intro')}</p>
        </div>
        <Button size="small" onClick={() => setBrowsing((open) => !open)}>
          {browsing ? null : <IconPlus />}
          {browsing ? t('close') : t('add')}
        </Button>
      </div>
      {items === undefined ? null : items.length === 0 ? (
        <p className="m-0 text-body-small text-fg-attention">{t('empty')}</p>
      ) : (
        <ul className="m-0 flex list-none flex-col divide-y divide-[var(--borderColor-muted)] rounded-medium border border-border-default p-0">
          {items.map((entry) => (
            <AllowedRow key={entry.id} workspaceId={workspaceId} entry={entry} refresh={refresh} />
          ))}
        </ul>
      )}
      {browsing && items !== undefined ? (
        <ModelBrowser
          workspaceId={workspaceId}
          allowed={items}
          providers={(providers.data?.items ?? []).filter((provider) => !provider.disabled)}
          refresh={refresh}
        />
      ) : null}
    </section>
  )
}
