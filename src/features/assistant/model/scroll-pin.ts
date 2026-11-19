export const PIN_THRESHOLD_PX = 80

export type ScrollMetrics = {
  scrollTop: number
  scrollHeight: number
  clientHeight: number
}

export function isPinned(metrics: ScrollMetrics, threshold: number = PIN_THRESHOLD_PX): boolean {
  return metrics.scrollHeight - metrics.scrollTop - metrics.clientHeight <= threshold
}
