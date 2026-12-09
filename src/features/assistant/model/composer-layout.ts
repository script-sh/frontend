export const MAX_MESSAGE = 4000

export type ComposerAction = 'send' | 'dictate'

export function composerAction(text: string, canDictate: boolean): ComposerAction {
  return canDictate && text.trim().length === 0 ? 'dictate' : 'send'
}
