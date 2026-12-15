export type Episode = { rule: { id: string }; machine_id: string; since: string }

const KEY_PREFIX = 'alerts.dismissed.'
const KEEP = 500

export function episodeKey(alert: Episode): string {
  return `${alert.rule.id}:${alert.machine_id}:${alert.since}`
}

export function readDismissed(workspaceId: string, storage: Pick<Storage, 'getItem'>): string[] {
  try {
    const raw = storage.getItem(KEY_PREFIX + workspaceId)
    const parsed: unknown = raw === null ? [] : JSON.parse(raw)
    return Array.isArray(parsed) ? parsed.filter((item) => typeof item === 'string') : []
  } catch {
    return []
  }
}

export function writeDismissed(
  workspaceId: string,
  keys: readonly string[],
  storage: Pick<Storage, 'setItem'>,
): void {
  try {
    storage.setItem(KEY_PREFIX + workspaceId, JSON.stringify(keys.slice(-KEEP)))
  } catch {
    return
  }
}

export function visibleAlerts<T extends Episode>(
  alerts: readonly T[],
  dismissed: readonly string[],
): T[] {
  const hidden = new Set(dismissed)
  return alerts.filter((alert) => !hidden.has(episodeKey(alert)))
}
