export type AvailabilityDay = { day: string; up_percent: number | null }

export type AvailabilityBand = 'up' | 'degraded' | 'down' | 'unknown'

export function bandOf(percent: number | null): AvailabilityBand {
  if (percent === null) return 'unknown'
  if (percent >= 99) return 'up'
  if (percent >= 90) return 'degraded'
  return 'down'
}

export function worstDay(days: readonly AvailabilityDay[]): AvailabilityDay | null {
  const known = days.filter((item) => item.up_percent !== null)
  if (known.length === 0) return null
  return known.reduce((worst, item) =>
    (item.up_percent ?? 100) < (worst.up_percent ?? 100) ? item : worst,
  )
}
