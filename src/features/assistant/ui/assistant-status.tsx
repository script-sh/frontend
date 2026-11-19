'use client'

import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { allowanceLeft, allowanceLimit } from '../model/allowance'
import { useAssistantState } from '../model/use-assistant'

export function AssistantStatus({ workspaceId }: { workspaceId: string }): ReactNode {
  const t = useTranslations('assistant.status')
  const state = useAssistantState(workspaceId)
  const data = state.data
  if (data === undefined || !data.enabled) return null

  if (data.source === 'workspace') {
    return (
      <p className="m-0 text-body-small text-fg-subtle">
        {t('ownModel', { model: data.model ?? '' })}
      </p>
    )
  }
  if (data.source === 'platform' && data.allowance !== null) {
    return (
      <p className="m-0 text-body-small text-fg-subtle">
        {t('allowance', {
          left: allowanceLeft(data.allowance),
          limit: allowanceLimit(data.allowance),
        })}
      </p>
    )
  }
  return null
}
