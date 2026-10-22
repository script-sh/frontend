import { type DraftEnvelope, readDraft } from './draft-storage'

export type StoredDraftCell = 'L1' | 'L2' | 'L3' | 'L4' | 'L5' | 'L6'

export type StoredDrafts = {
  cell: StoredDraftCell
  active: DraftEnvelope | null
  deferred: DraftEnvelope | null
}

export function classifyStoredDrafts(args: {
  active: DraftEnvelope | null
  deferred: DraftEnvelope | null
  currentVersionNumber: number
}): StoredDrafts {
  const { active, deferred, currentVersionNumber } = args
  const found = { active, deferred }

  if (active === null) {
    return { ...found, cell: deferred === null ? 'L1' : 'L2' }
  }

  if (active.baseVersionNumber === currentVersionNumber) {
    return { ...found, cell: deferred === null ? 'L3' : 'L4' }
  }

  return { ...found, cell: deferred === null ? 'L5' : 'L6' }
}

export function readStoredDrafts(playbookId: string, currentVersionNumber: number): StoredDrafts {
  return classifyStoredDrafts({
    active: readDraft(playbookId, 'active'),
    deferred: readDraft(playbookId, 'deferred'),
    currentVersionNumber,
  })
}
