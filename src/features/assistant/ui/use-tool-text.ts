'use client'

import { useTranslations } from 'next-intl'
import { translateKey } from '@/shared/i18n/translate-key'
import { type ToolStep, toolCopy } from '../model/labels'

export type ToolText = { label: string; outcome: string | null; refused: boolean; steered: boolean }

export function useToolText(): (step: ToolStep) => ToolText {
  const root = useTranslations()
  return (step) => {
    const copy = toolCopy(step)
    const label = 'key' in copy.label ? translateKey(root, copy.label.key) : copy.label.text
    const refusedWord = translateKey(root, 'assistant.parts.refused')
    const outcome =
      copy.refusal !== null
        ? translateKey(root, copy.refusal.key, { code: copy.refusal.code })
        : copy.refused
          ? `${refusedWord}${step.code === null ? '' : ` (${step.code})`}`
          : null
    return {
      label,
      outcome,
      refused: copy.refused,
      steered: step.local && step.code === 'id_not_seen',
    }
  }
}
