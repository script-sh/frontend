import type { DiskEntry, InspectionResult, LogLine, ProcessRow, TreeNode } from '../api/inspections'

export function asProcesses(result: InspectionResult | null): ProcessRow[] | null {
  return result !== null && 'processes' in result ? result.processes : null
}

export function asTree(
  result: InspectionResult | null,
): { nodes: TreeNode[]; truncated: boolean } | null {
  return result !== null && 'nodes' in result ? result : null
}

export function asLog(result: InspectionResult | null): LogLine[] | null {
  return result !== null && 'lines' in result ? result.lines : null
}

export function asDisk(
  result: InspectionResult | null,
): { path: string; entries: DiskEntry[]; truncated: boolean; complete: boolean } | null {
  return result !== null && 'entries' in result ? result : null
}

export type LogTone = 'danger' | 'attention' | 'neutral'

export function priorityTone(priority: number): LogTone {
  if (priority <= 3) return 'danger'
  if (priority === 4) return 'attention'
  return 'neutral'
}

export function searchLines(lines: readonly LogLine[], query: string): LogLine[] {
  const needle = query.trim().toLowerCase()
  if (needle === '') return [...lines]
  return lines.filter((line) => line.message.toLowerCase().includes(needle))
}

export function shareOf(value: number, biggest: number): number {
  if (biggest <= 0 || value <= 0) return 0
  return Math.min(100, Math.max(1, Math.round((value / biggest) * 100)))
}

export function childOf(path: string, top: string): string | null {
  if (path === top || (top !== '/' && !path.startsWith(`${top}/`))) return null
  const rest = top === '/' ? path.slice(1) : path.slice(top.length + 1)
  return rest.includes('/') || rest === '' ? null : path
}

export function directChildren(entries: readonly DiskEntry[], top: string): DiskEntry[] {
  return entries
    .filter((entry) => childOf(entry.path, top) !== null)
    .sort((a, b) => b.bytes - a.bytes)
}

export function mountFor(path: string, mounts: readonly string[]): string | null {
  const covering = mounts
    .filter((mount) => mount === '/' || path === mount || path.startsWith(`${mount}/`))
    .sort((a, b) => b.length - a.length)
  return covering[0] ?? null
}

export function formatBytes(bytes: number): string {
  const units = ['B', 'KB', 'MB', 'GB', 'TB']
  let value = bytes
  let unit = 0
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024
    unit += 1
  }
  return `${unit === 0 ? value : value.toFixed(value >= 10 ? 0 : 1)} ${units[unit]}`
}
