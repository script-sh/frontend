import type { CalendarDay, Change } from '../api/changes'

export type DayGroup = { day: string; items: Change[] }

export function utcDay(iso: string): string {
  return iso.slice(0, 10)
}

export function groupByDay(items: readonly Change[]): DayGroup[] {
  const groups: DayGroup[] = []
  for (const item of items) {
    const day = utcDay(item.at)
    const last = groups.at(-1)
    if (last !== undefined && last.day === day) last.items.push(item)
    else groups.push({ day, items: [item] })
  }
  return groups
}

export type Cell = { day: string; managed: number; unmanaged: number; column: number; row: number }

const DAY_MS = 86_400_000
export const CALENDAR_WEEKS = 53

function mondayRow(date: Date): number {
  return (date.getUTCDay() + 6) % 7
}

export function calendarCells(days: readonly CalendarDay[], today: Date): Cell[] {
  const counts = new Map(days.map((entry) => [entry.day, entry]))
  const end = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate())
  const lastRow = mondayRow(new Date(end))
  const total = (CALENDAR_WEEKS - 1) * 7 + lastRow + 1
  const cells: Cell[] = []
  for (let index = 0; index < total; index += 1) {
    const date = new Date(end - (total - 1 - index) * DAY_MS)
    const day = date.toISOString().slice(0, 10)
    const found = counts.get(day)
    cells.push({
      day,
      managed: found?.managed ?? 0,
      unmanaged: found?.unmanaged ?? 0,
      column: Math.floor(index / 7),
      row: index % 7,
    })
  }
  return cells
}

export function intensity(count: number): number {
  if (count <= 0) return 0
  if (count < 5) return 0.35
  if (count < 25) return 0.6
  return 1
}
