import type { Href } from '@/shared/config/routes'

const CONTROL_CHARS = /[\x00-\x1f\x7f]/

const hasUnsafePattern = (value: string): boolean =>
  value.startsWith('//') ||
  value.startsWith('/\\') ||
  value.includes('\\') ||
  value.includes(':') ||
  CONTROL_CHARS.test(value)

export function safeNext(raw: string | null | undefined): Href | null {
  if (typeof raw !== 'string' || raw.length === 0) return null
  if (!raw.startsWith('/')) return null
  if (hasUnsafePattern(raw)) return null

  let decoded: string
  try {
    decoded = decodeURIComponent(raw)
  } catch {
    return null
  }
  if (decoded !== raw && hasUnsafePattern(decoded)) return null

  return raw as Href
}
