import type { Locale } from '@/shared/i18n/locales'
import type { Messages } from '@/shared/i18n/types'

declare module 'next-intl' {
  interface AppConfig {
    Locale: Locale
    Messages: Messages
  }
}
