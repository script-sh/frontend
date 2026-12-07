const MAX_VIEWPORT_RATIO = 0.4

export function composerSize(
  contentHeight: number,
  viewportHeight: number,
): {
  height: number
  scrolls: boolean
} {
  const limit = Math.floor(viewportHeight * MAX_VIEWPORT_RATIO)
  return contentHeight > limit
    ? { height: limit, scrolls: true }
    : { height: contentHeight, scrolls: false }
}
