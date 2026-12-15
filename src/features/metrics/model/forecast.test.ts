import { describe, expect, it } from 'vitest'
import { type DiskForecast, daysLabel, forecastTone, mostUrgent } from './forecast'

function disk(over: Partial<DiskForecast>): DiskForecast {
  return {
    mount: '/',
    outlook: 'filling',
    used_percent: 50,
    slope_per_day: 1,
    r_squared: 0.95,
    days_until_full: 30,
    full_at: null,
    ...over,
  }
}

describe('forecast tone', () => {
  it('turns red under a week, amber under two, and a nearly full disk is red whatever the outlook', () => {
    expect(forecastTone(disk({ days_until_full: 3 }))).toBe('danger')
    expect(forecastTone(disk({ days_until_full: 10 }))).toBe('attention')
    expect(forecastTone(disk({ days_until_full: 40 }))).toBe('success')
    expect(forecastTone(disk({ outlook: 'steady', days_until_full: null, used_percent: 93 }))).toBe(
      'danger',
    )
  })
})

describe('the most urgent disk', () => {
  it('is the one filling soonest, and nothing when none is filling with a date', () => {
    const items = [
      disk({ mount: '/a', days_until_full: 20 }),
      disk({ mount: '/b', days_until_full: 4 }),
      disk({ mount: '/c', outlook: 'unclear', days_until_full: null }),
    ]
    expect(mostUrgent(items)?.mount).toBe('/b')
    expect(mostUrgent([items[2] as DiskForecast])).toBeNull()
  })
})

describe('days label', () => {
  it('says today under a day and rounds otherwise', () => {
    expect(daysLabel(0.4)).toEqual({ unit: 'today', count: 0 })
    expect(daysLabel(5.6)).toEqual({ unit: 'days', count: 6 })
  })
})
