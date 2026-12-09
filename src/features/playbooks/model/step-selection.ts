export function selectionAfter(
  steps: readonly { key: string }[],
  selectedKey: string | null,
): number | null {
  if (steps.length === 0) return null
  const found = steps.findIndex((step) => step.key === selectedKey)
  return found === -1 ? 0 : found
}
