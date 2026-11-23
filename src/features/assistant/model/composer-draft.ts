let pending: string | null = null

export function offerComposerDraft(text: string): void {
  pending = text
}

export function peekComposerDraft(): string | null {
  return pending
}

export function clearComposerDraft(): void {
  pending = null
}
