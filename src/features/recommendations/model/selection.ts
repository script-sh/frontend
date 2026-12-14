import type { Recommendation, RecommendationGroup, RecommendationKey } from '../api/recommendations'
import { RECOMMENDATION_GROUPS } from '../api/recommendations'

export function keyOf(item: RecommendationKey): string {
  return `${item.rule}\u0000${item.subject}`
}

export function groupItems(
  items: readonly Recommendation[],
): { group: RecommendationGroup; items: Recommendation[] }[] {
  return RECOMMENDATION_GROUPS.map((group) => ({
    group,
    items: items.filter((item) => item.group === group),
  })).filter((entry) => entry.items.length > 0)
}

export function draftable(item: Recommendation): boolean {
  return item.step !== null && !item.dismissed
}

export function chosenKeys(
  items: readonly Recommendation[],
  chosen: ReadonlySet<string>,
): RecommendationKey[] {
  return items
    .filter((item) => draftable(item) && chosen.has(keyOf(item)))
    .map(({ rule, subject }) => ({ rule, subject }))
}

export function chosenSaves(items: readonly Recommendation[], chosen: ReadonlySet<string>): number {
  return items
    .filter((item) => draftable(item) && chosen.has(keyOf(item)))
    .reduce((total, item) => total + (item.saves_mb ?? 0), 0)
}

export function formatSize(mb: number): string {
  return mb >= 1024 ? `${(mb / 1024).toFixed(1)} GB` : `${mb} MB`
}
