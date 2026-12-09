'use client'

import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { Segmented } from '@/shared/ui/segmented'
import type { StepPayloadDraft } from '../model/step-draft'

export const PRESENCE_MODULES = [
  'package',
  'directory',
  'file',
  'line_in_file',
  'user',
  'group',
  'cron',
] as const

type PresenceModule = (typeof PRESENCE_MODULES)[number]
type Presence = 'present' | 'absent'

function presenceOf(payload: StepPayloadDraft): { module: PresenceModule; state: Presence } | null {
  const module = PRESENCE_MODULES.find((candidate) => candidate === payload.module)
  if (module === undefined || !('state' in payload)) return null
  return payload.state === 'present' || payload.state === 'absent'
    ? { module, state: payload.state }
    : null
}

export function ActionChoice({
  payload,
  onChange,
}: {
  payload: StepPayloadDraft
  onChange(state: Presence): void
}): ReactNode {
  const t = useTranslations('playbooks.fields')
  const presence = presenceOf(payload)
  if (presence === null) return null

  return (
    <div className="flex flex-wrap items-center gap-3">
      <span className="text-body-medium text-weight-medium text-fg-default">{t('action')}</span>
      <Segmented
        label={t('action')}
        value={presence.state}
        options={[
          { value: 'present', label: t(`actions.${presence.module}.present`) },
          { value: 'absent', label: t(`actions.${presence.module}.absent`) },
        ]}
        onChange={onChange}
      />
      <span className="text-body-small text-fg-muted">
        {t(`actions.${presence.module}.${presence.state}Hint`)}
      </span>
    </div>
  )
}
