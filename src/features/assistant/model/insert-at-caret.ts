export type Insertion = { text: string; caret: number; truncated: boolean }

const HIGH_SURROGATE = /[\uD800-\uDBFF]$/

function cutToRoom(inserted: string, room: number): string {
  if (inserted.length <= room) return inserted
  const cut = inserted.slice(0, Math.max(0, room)).replace(HIGH_SURROGATE, '')
  return cut.trimEnd()
}

export function insertAtCaret(
  text: string,
  selectionStart: number,
  selectionEnd: number,
  inserted: string,
  max: number,
): Insertion {
  const start = Math.min(selectionStart, selectionEnd)
  const end = Math.max(selectionStart, selectionEnd)
  const before = text.slice(0, start)
  const after = text.slice(end)
  const lead = before !== '' && !/\s$/.test(before) ? ' ' : ''
  const trail = after !== '' && !/^\s/.test(after) ? ' ' : ''
  const room = max - before.length - after.length - lead.length - trail.length
  const piece = cutToRoom(inserted, room)
  if (piece === '') {
    return { text, caret: selectionEnd, truncated: inserted !== '' }
  }
  return {
    text: `${before}${lead}${piece}${trail}${after}`,
    caret: before.length + lead.length + piece.length,
    truncated: piece.length < inserted.length,
  }
}
