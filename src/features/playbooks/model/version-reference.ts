const UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i

const AFTER_PULL = new RegExp(`/pull/(${UUID.source})(?:/|$)`, 'i')
const AFTER_VERSIONS = new RegExp(`/versions/(${UUID.source})(?:/|$)`, 'i')
const BARE = new RegExp(`^${UUID.source}$`, 'i')
const FIRST_URL = /https?:\/\/\S+/i

function pathOf(raw: string): string | null {
  try {
    return new URL(raw).pathname
  } catch {
    return null
  }
}

export function parseVersionReference(raw: string): string | null {
  const trimmed = raw.trim()
  if (BARE.test(trimmed)) return trimmed.toLowerCase()
  const path = pathOf(FIRST_URL.exec(trimmed)?.[0] ?? trimmed)
  if (path === null) return null
  const found = AFTER_PULL.exec(path) ?? AFTER_VERSIONS.exec(path)
  return found?.[1]?.toLowerCase() ?? null
}

export function forkTitle(source: string): string {
  const suffix = ' (fork)'
  return `${source.slice(0, 200 - suffix.length).trimEnd()}${suffix}`
}
