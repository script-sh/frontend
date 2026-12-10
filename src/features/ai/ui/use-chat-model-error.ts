'use client'

import { useTranslations } from 'next-intl'
import { translateKey } from '@/shared/i18n/translate-key'
import { errorCopyKey } from '@/shared/lib/errors/error-copy'
import { ApiError } from '@/shared/lib/http/api-error'
import { normalizeThrown } from '@/shared/lib/http/normalize-error'
import type { TestOutcome } from '../api/providers'

const OWN_ERRORS = [
  'ai_model_not_in_catalog',
  'ai_model_unavailable',
  'ai_model_no_tools',
  'ai_model_needs_details',
  'ai_effort_unsupported',
  'ai_chat_model_exists',
  'ai_chat_model_limit',
  'ai_chat_model_is_default',
  'ai_provider_is_disabled',
  'ai_budget_needs_cost',
] as const

const TEST_CODES = ['no_tool_calls', 'effort_rejected'] as const

const OUTCOMES: readonly TestOutcome[] = [
  'ok',
  'insufficient_funds',
  'invalid_key',
  'rate_limited',
  'provider_down',
  'model_rejected',
  'no_structured_output',
]

function oneOf<T extends string>(values: readonly T[], value: string): T | undefined {
  return values.find((item) => item === value)
}

export function useChatModelError(): (cause: unknown) => string | null {
  const t = useTranslations('ai.chatModels.errors')
  const outcomes = useTranslations('ai.providers.outcomes')
  const root = useTranslations()
  return (cause) => {
    if (cause === null || cause === undefined) return null
    const error = ApiError.is(cause) ? cause : normalizeThrown(cause)
    const own = oneOf(OWN_ERRORS, error.code)
    if (own !== undefined) return t(own)
    if (error.code === 'ai_test_failed') {
      const code = error.fields[0]?.code ?? ''
      const tested = oneOf(TEST_CODES, code)
      if (tested !== undefined) return t(tested)
      const outcome = oneOf(OUTCOMES, code)
      return t('testFailed', { outcome: outcome === undefined ? code : outcomes(outcome) })
    }
    return translateKey(root, errorCopyKey(error, 'generic'))
  }
}
