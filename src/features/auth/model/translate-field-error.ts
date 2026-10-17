import type { useTranslations } from 'next-intl'
import type { FieldError } from 'react-hook-form'
import { translateKey } from '@/shared/i18n/translate-key'

export function fieldErrorProps(
  t: ReturnType<typeof useTranslations>,
  error?: FieldError,
): { error?: string } {
  if (!error?.message) return {}
  return { error: translateKey(t, error.message) }
}
