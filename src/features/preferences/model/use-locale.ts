'use client'

import { useLocale } from 'next-intl'
import { useCallback } from 'react'
import { LOCALE_COOKIE, type Locale } from '@/shared/i18n/locales'
import { useRouter } from '@/shared/i18n/navigation'

const COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 365

export function useLocalePreference(): { locale: Locale; setLocale(locale: Locale): void } {
  const locale = useLocale()
  const router = useRouter()

  const setLocale = useCallback(
    (next: Locale) => {
      document.cookie = `${LOCALE_COOKIE}=${next}; Max-Age=${COOKIE_MAX_AGE_SECONDS}; Path=/; SameSite=Lax`
      router.refresh()
    },
    [router],
  )

  return { locale, setLocale }
}
