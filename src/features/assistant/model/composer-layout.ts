export const COMPOSER_MAX_VIEWPORT_RATIO = 0.4

export type ComposerSize = { height: number; scrolls: boolean }

export function composerSize(
  contentHeight: number,
  viewportHeight: number,
  ratio: number = COMPOSER_MAX_VIEWPORT_RATIO,
): ComposerSize {
  const limit = Math.floor(viewportHeight * ratio)
  return contentHeight > limit
    ? { height: limit, scrolls: true }
    : { height: contentHeight, scrolls: false }
}

export type ComposerAction = 'send' | 'dictate'

export function composerAction(text: string, canDictate: boolean): ComposerAction {
  return canDictate && text.trim().length === 0 ? 'dictate' : 'send'
}
