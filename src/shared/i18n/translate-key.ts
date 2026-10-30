import type { useTranslations } from 'next-intl'

type Translator = ReturnType<typeof useTranslations>
type UntypedTranslator = (key: string, values?: Record<string, string>) => string

export function translateKey(t: Translator, key: string, values?: Record<string, string>): string {
  return (t as unknown as UntypedTranslator)(key, values)
}
