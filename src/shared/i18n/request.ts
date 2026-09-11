import { cookies, headers } from 'next/headers'
import { getRequestConfig } from 'next-intl/server'
import { defaultLocale, LOCALE_COOKIE, type Locale, locales } from '@/shared/i18n/locales'

function isLocale(value: string): value is Locale {
  return (locales as readonly string[]).includes(value)
}

function negotiateFromAcceptLanguage(header: string | null): Locale | null {
  if (!header) return null

  const ranked = header
    .split(',')
    .map((part) => {
      const [tagRaw, qualityRaw] = part.trim().split(';q=')
      const tag = (tagRaw ?? '').trim().toLowerCase()
      const quality = qualityRaw === undefined ? 1 : Number.parseFloat(qualityRaw)
      return { tag, quality: Number.isNaN(quality) ? 1 : quality }
    })
    .sort((a, b) => b.quality - a.quality)

  for (const { tag } of ranked) {
    const primary = tag.split('-')[0] ?? ''
    if (isLocale(primary)) return primary
  }
  return null
}

async function resolveLocale(): Promise<Locale> {
  const cookieStore = await cookies()
  const cookieValue = cookieStore.get(LOCALE_COOKIE)?.value
  if (cookieValue && isLocale(cookieValue)) return cookieValue

  const headerStore = await headers()
  const negotiated = negotiateFromAcceptLanguage(headerStore.get('accept-language'))
  if (negotiated) return negotiated

  return defaultLocale
}

export default getRequestConfig(async () => {
  const locale = await resolveLocale()
  const messages = (await import(`./messages/${locale}.json`)).default

  return { locale, messages }
})
