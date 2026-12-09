'use client'

import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { isAutoApplyCommand } from '../model/playbook-mode'
import type { Chat } from '../model/use-chat'
import { useComposerOpen } from '../model/use-composer-open'
import { usePageContext } from '../model/use-page-context'

export function SuggestionChips({
  items,
  chat,
  workspaceId,
}: {
  items: readonly string[]
  chat: Chat
  workspaceId: string
}): ReactNode {
  const t = useTranslations('assistant.suggestions')
  const open = useComposerOpen(chat, workspaceId)
  const pageContext = usePageContext()
  const disabled = !open || chat.working || chat.sending
  const suggestions = items.filter((item) => !isAutoApplyCommand(item))
  if (suggestions.length === 0) return null
  return (
    <div className="step-arrive flex flex-col gap-1.5">
      <span className="text-body-small text-fg-subtle">{t('caption')}</span>
      <ul aria-label={t('label')} className="m-0 flex list-none flex-wrap gap-2 p-0">
        {suggestions.map((item) => (
          <li key={item}>
            <button
              type="button"
              disabled={disabled}
              onClick={() => void chat.send(item, pageContext)}
              className="cursor-pointer rounded-full border border-border-default bg-control px-3 py-1.5 text-left text-body-small text-fg-default transition-colors duration-[var(--duration-fast)] ease-[var(--easing)] hover:bg-muted disabled:cursor-not-allowed disabled:text-fg-disabled"
            >
              {item}
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
