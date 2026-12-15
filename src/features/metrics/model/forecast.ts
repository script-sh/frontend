import type { MeterTone } from '@/shared/ui/chart/meter'

export type Outlook = 'filling' | 'steady' | 'unclear' | 'not_enough_data'

export type DiskForecast = {
  mount: string
  outlook: Outlook
  used_percent: number | null
  slope_per_day: number | null
  r_squared: number | null
  days_until_full: number | null
  full_at: string | null
}

export function forecastTone(item: DiskForecast): MeterTone {
  if (item.outlook === 'filling' && item.days_until_full !== null) {
    if (item.days_until_full < 7) return 'danger'
    if (item.days_until_full < 14) return 'attention'
  }
  if ((item.used_percent ?? 0) >= 90) return 'danger'
  return 'success'
}

export function mostUrgent(items: readonly DiskForecast[]): DiskForecast | null {
  const filling = items.filter(
    (item) => item.outlook === 'filling' && item.days_until_full !== null,
  )
  if (filling.length === 0) return null
  return filling.reduce((first, item) =>
    (item.days_until_full ?? 0) < (first.days_until_full ?? 0) ? item : first,
  )
}

export function daysLabel(days: number): { unit: 'today' | 'days'; count: number } {
  if (days < 1) return { unit: 'today', count: 0 }
  return { unit: 'days', count: Math.round(days) }
}
