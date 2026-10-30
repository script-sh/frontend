export const MAX_TAGS = 10
export const MAX_TAG_LENGTH = 32

const TAG = /^[a-z0-9][a-z0-9-]{0,31}$/

export function splitTagInput(raw: string): string[] {
  return raw
    .split(/[\s,]+/)
    .map((part) => part.trim().toLowerCase())
    .filter((part) => part.length > 0)
}

export function isValidTag(tag: string): boolean {
  return TAG.test(tag)
}

export function mergeTags(current: readonly string[], incoming: readonly string[]): string[] {
  return [...new Set([...current, ...incoming])].sort()
}

export function exceedsTagLimit(tags: readonly string[]): boolean {
  return new Set(tags).size > MAX_TAGS
}
