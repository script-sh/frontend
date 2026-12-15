import type { MeterTone } from '@/shared/ui/chart/meter'
import type { HealthGrade } from '../api/health'

const TONES: Record<HealthGrade, MeterTone> = {
  good: 'success',
  fair: 'attention',
  poor: 'danger',
  critical: 'danger',
  unknown: 'neutral',
}

export function toneOf(grade: HealthGrade): MeterTone {
  return TONES[grade]
}

export function toneOfScore(score: number): MeterTone {
  if (score >= 90) return 'success'
  if (score >= 70) return 'attention'
  return 'danger'
}

export function coveragePercent(coverage: number): number {
  return Math.round(Math.min(1, Math.max(0, coverage)) * 100)
}
