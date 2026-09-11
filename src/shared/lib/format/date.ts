import type { Locale } from '@/shared/i18n/locales'

const JOINED_PREFIX: Record<Locale, string> = {
  en: 'Joined',
  ru: 'Регистрация:',
}

const SECOND_MS = 1_000
const MINUTE_MS = 60 * SECOND_MS
const HOUR_MS = 60 * MINUTE_MS
const DAY_MS = 24 * HOUR_MS
const MONTH_MS = 30 * DAY_MS
const YEAR_MS = 365 * DAY_MS

export function formatJoinedAt(iso: string, locale: Locale): string {
  const date = new Date(iso)
  const formatted = new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' }).format(date)
  return `${JOINED_PREFIX[locale]} ${formatted}`
}

export function formatAbsolute(iso: string, locale: Locale): string {
  const date = new Date(iso)
  return new Intl.DateTimeFormat(locale, { dateStyle: 'long', timeStyle: 'short' }).format(date)
}

export function formatRelative(iso: string, locale: Locale, now: Date = new Date()): string {
  const date = new Date(iso)
  const diffMs = date.getTime() - now.getTime()
  const formatter = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' })
  const absMs = Math.abs(diffMs)

  if (absMs < MINUTE_MS) return formatter.format(Math.round(diffMs / SECOND_MS), 'second')
  if (absMs < HOUR_MS) return formatter.format(Math.round(diffMs / MINUTE_MS), 'minute')
  if (absMs < DAY_MS) return formatter.format(Math.round(diffMs / HOUR_MS), 'hour')
  if (absMs < MONTH_MS) return formatter.format(Math.round(diffMs / DAY_MS), 'day')
  if (absMs < YEAR_MS) return formatter.format(Math.round(diffMs / MONTH_MS), 'month')
  return formatter.format(Math.round(diffMs / YEAR_MS), 'year')
}
