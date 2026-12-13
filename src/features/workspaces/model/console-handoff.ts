import type { ConsolePath } from '@/shared/config/console'

export function consoleDestination(
  handoffUrl: string,
  consoleUrl: string | null,
  next: ConsolePath | null,
): string | null {
  if (consoleUrl === null) return null
  try {
    const target = new URL(handoffUrl)
    if (target.origin !== new URL(consoleUrl).origin) return null
    if (next !== null) {
      const fragment = new URLSearchParams(target.hash.slice(1))
      fragment.set('next', next)
      target.hash = fragment.toString()
    }
    return target.toString()
  } catch {
    return null
  }
}

export function managesOrganization(role: string | null | undefined): boolean {
  return role === 'owner' || role === 'admin'
}
