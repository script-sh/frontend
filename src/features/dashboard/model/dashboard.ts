import type { HealthGrade } from '@/features/health'

export const GRADE_ORDER: readonly HealthGrade[] = ['good', 'fair', 'poor', 'critical', 'unknown']

export type GradeSegment = { grade: HealthGrade; count: number; share: number }

export function gradeSegments(grades: Partial<Record<HealthGrade, number>>): GradeSegment[] {
  const total = GRADE_ORDER.reduce((sum, grade) => sum + Math.max(0, grades[grade] ?? 0), 0)
  if (total === 0) return []
  return GRADE_ORDER.flatMap((grade) => {
    const count = Math.max(0, grades[grade] ?? 0)
    return count === 0 ? [] : [{ grade, count, share: count / total }]
  })
}

export type TrendPoint = { day: string; score: number }

export type TrendLine = { points: string; last: { x: number; y: number } | null }

const PAD = 6

export function trendLine(trend: readonly TrendPoint[], width: number, height: number): TrendLine {
  if (trend.length === 0) return { points: '', last: null }
  const ordered = [...trend].sort((a, b) => a.day.localeCompare(b.day))
  const innerWidth = width - PAD * 2
  const innerHeight = height - PAD * 2
  const coords = ordered.map((item, index) => ({
    x: PAD + (ordered.length === 1 ? innerWidth / 2 : (index / (ordered.length - 1)) * innerWidth),
    y: PAD + (1 - Math.min(100, Math.max(0, item.score)) / 100) * innerHeight,
  }))
  return {
    points: coords.map(({ x, y }) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' '),
    last: coords[coords.length - 1] ?? null,
  }
}

export function direction(trend: readonly TrendPoint[]): 'up' | 'down' | 'flat' | null {
  if (trend.length < 2) return null
  const ordered = [...trend].sort((a, b) => a.day.localeCompare(b.day))
  const delta = (ordered[ordered.length - 1]?.score ?? 0) - (ordered[0]?.score ?? 0)
  if (delta >= 3) return 'up'
  if (delta <= -3) return 'down'
  return 'flat'
}
