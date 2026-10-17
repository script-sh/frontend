'use client'

import { useCallback, useEffect, useMemo, useReducer, useRef } from 'react'
import type { OsTargetValue, PlaybookResponse, StepResponse } from '../api/types'
import {
  clearDraft,
  type DraftEnvelope,
  type DraftSlot,
  flushActiveSlot,
  isDraftStorageAvailable,
  moveActiveToDeferred,
  readDraft,
  scheduleActiveWrite,
  type WriteResult,
  writeActiveSlotNow,
} from './draft-storage'
import { asOsTarget, OS_TARGETS } from './os-target'
import {
  type ArgvDraft,
  duplicateStepDraft,
  type EditorState,
  moveStep,
  newArgvDraft,
  newStepDraft,
  removeArgv,
  type StepDraft,
  type StepModule,
  type StepPayloadDraft,
  sameSteps,
  setArgvValue,
  withFreshKeys,
} from './step-draft'
import { fromStepResponse } from './step-serialise'

export const NEW_PLAYBOOK_DRAFT_ID = 'new'

export type DraftMode = 'create' | 'edit'

export type DraftPhase =
  | 'loading'
  | 'clean'
  | 'dirty'
  | 'stalePrompt'
  | 'staleDeferred'
  | 'publishing'
  | 'deleted'

export type LoadCell = 'L1' | 'L2' | 'L3' | 'L4' | 'L5' | 'L6' | 'L7' | 'L8'

export type { EditorState }

export type EditorAction =
  | { type: 'setTitle'; value: string }
  | { type: 'setOsTarget'; value: OsTargetValue }
  | { type: 'addStep'; module: StepModule }
  | { type: 'quickAdd'; step: StepDraft }
  | { type: 'duplicateStep'; key: string }
  | { type: 'removeStep'; key: string }
  | { type: 'undoRemove' }
  | { type: 'moveStep'; key: string; to: number }
  | { type: 'patchPayload'; key: string; patch: Partial<StepPayloadDraft> }
  | { type: 'setArgvValue'; key: string; argvKey: string; value: string }
  | { type: 'addArgv'; key: string }
  | { type: 'removeArgv'; key: string; argvKey: string }
  | { type: 'replaceAll'; state: EditorState }

type ResolvedEditorAction =
  | Exclude<EditorAction, { type: 'addStep' } | { type: 'duplicateStep' } | { type: 'addArgv' }>
  | { type: 'addStep'; module: StepModule; step: StepDraft }
  | { type: 'duplicateStep'; key: string; copy: StepDraft | null }
  | { type: 'addArgv'; key: string; argv: ArgvDraft }

type LoadOutcome = {
  mode: DraftMode
  cell: LoadCell
  phase: DraftPhase
  editor: EditorState
  snapshot: EditorState
  baseVersionNumber: number | null
  staleActive: DraftEnvelope | null
  setAside: DraftEnvelope | null
  setAsideSlot: DraftSlot | null
  serverMoved: boolean
}

type Model = {
  mode: DraftMode
  phase: DraftPhase
  returnPhase: DraftPhase | null
  loadedAs: LoadCell | null
  editor: EditorState
  snapshot: EditorState | null
  baseVersionNumber: number | null
  staleActive: DraftEnvelope | null
  setAside: DraftEnvelope | null
  setAsideSlot: DraftSlot | null
  serverMoved: boolean
  lastRemoved: { step: StepDraft; index: number } | null
  storageRefused: boolean
  persist: { immediate: boolean; token: number } | null
  token: number
}

function resolveEditorAction(action: EditorAction, editor: EditorState): ResolvedEditorAction {
  if (action.type === 'addStep') return { ...action, step: newStepDraft(action.module) }
  if (action.type === 'addArgv') return { ...action, argv: newArgvDraft() }
  if (action.type === 'duplicateStep') {
    const source = editor.steps.find((step) => step.key === action.key)
    return { ...action, copy: source === undefined ? null : duplicateStepDraft(source) }
  }
  return action
}

type ModelAction =
  | { type: 'loaded'; outcome: LoadOutcome }
  | { type: 'persistSettled'; token: number }
  | { type: 'writeRefused' }
  | { type: 'restoreStale'; editor: EditorState }
  | { type: 'deferred'; stored: boolean; envelope: DraftEnvelope | null }
  | { type: 'restoreSetAside'; editor: EditorState; stored: boolean }
  | { type: 'discardSetAside' }
  | { type: 'discardChanges' }
  | { type: 'publishStarted' }
  | { type: 'publishFailed' }
  | { type: 'published'; editor: EditorState; versionNumber: number }
  | {
      type: 'serverMoved'
      snapshot: EditorState
      versionNumber: number
      staleActive: DraftEnvelope | null
    }
  | { type: 'deleted' }
  | { type: 'renamed'; title: string }
  | { type: 'edit'; action: ResolvedEditorAction }

const EMPTY_EDITOR: EditorState = { title: '', osTarget: OS_TARGETS[0], steps: [] }

const INITIAL: Model = {
  mode: 'edit',
  phase: 'loading',
  returnPhase: null,
  loadedAs: null,
  editor: EMPTY_EDITOR,
  snapshot: null,
  baseVersionNumber: null,
  staleActive: null,
  setAside: null,
  setAsideSlot: null,
  serverMoved: false,
  lastRemoved: null,
  storageRefused: false,
  persist: null,
  token: 0,
}

export function editorFromServer(playbook: PlaybookResponse): EditorState {
  return {
    title: playbook.title,
    osTarget: asOsTarget(playbook.current_version.os_target),
    steps: playbook.current_version.steps.map(fromStepResponse),
  }
}

export function editorFromEnvelope(envelope: DraftEnvelope, fallbackTitle: string): EditorState {
  return {
    title: envelope.title ?? fallbackTitle,
    osTarget: envelope.osTarget,
    steps: envelope.steps.map((step) => ({
      key: crypto.randomUUID(),
      payload: withFreshKeys(step.payload),
      context: step.context,
      hashId: step.hashId,
    })),
  }
}

function documentsDiffer(editor: EditorState, snapshot: EditorState, mode: DraftMode): boolean {
  if (mode === 'create' && editor.title !== snapshot.title) return true
  return editor.osTarget !== snapshot.osTarget || !sameSteps(editor.steps, snapshot.steps)
}

function resolveLoad(
  mode: DraftMode,
  draftId: string,
  server: PlaybookResponse | null,
): LoadOutcome {
  const base = {
    staleActive: null,
    setAside: null,
    setAsideSlot: null,
    serverMoved: false,
  } as const
  const createOutcome = { ...base, mode: 'create' } as const
  const editOutcome = { ...base, mode: 'edit' } as const

  if (mode === 'create' || server === null) {
    const active = readDraft(draftId, 'active')
    if (active === null) {
      return {
        ...createOutcome,
        cell: 'L7',
        phase: 'clean',
        editor: EMPTY_EDITOR,
        snapshot: EMPTY_EDITOR,
        baseVersionNumber: null,
      }
    }
    const editor = editorFromEnvelope(active, '')
    const phase = documentsDiffer(editor, EMPTY_EDITOR, 'create') ? 'dirty' : 'clean'
    return {
      ...createOutcome,
      cell: 'L7',
      phase,
      editor,
      snapshot: EMPTY_EDITOR,
      baseVersionNumber: null,
    }
  }

  const snapshot = editorFromServer(server)
  const baseVersionNumber = server.current_version.version_number
  const active = readDraft(draftId, 'active')
  const deferred = readDraft(draftId, 'deferred')

  if (active === null) {
    return deferred === null
      ? {
          ...editOutcome,
          cell: 'L1',
          phase: 'clean',
          editor: snapshot,
          snapshot,
          baseVersionNumber,
        }
      : {
          mode: 'edit',
          cell: 'L2',
          phase: 'staleDeferred',
          editor: snapshot,
          snapshot,
          baseVersionNumber,
          staleActive: null,
          setAside: deferred,
          setAsideSlot: 'deferred',
          serverMoved: false,
        }
  }

  const current = active.baseVersionNumber === baseVersionNumber
  const fromActive = editorFromEnvelope(active, server.title)

  if (current && deferred === null) {
    const phase = documentsDiffer(fromActive, snapshot, 'edit') ? 'dirty' : 'clean'
    return { ...editOutcome, cell: 'L3', phase, editor: fromActive, snapshot, baseVersionNumber }
  }

  if (current) {
    return {
      mode: 'edit',
      cell: 'L4',
      phase: 'staleDeferred',
      editor: fromActive,
      snapshot,
      baseVersionNumber,
      staleActive: null,
      setAside: deferred,
      setAsideSlot: 'deferred',
      serverMoved: false,
    }
  }

  if (deferred === null) {
    return {
      mode: 'edit',
      cell: 'L5',
      phase: 'stalePrompt',
      editor: snapshot,
      snapshot,
      baseVersionNumber,
      staleActive: active,
      setAside: null,
      setAsideSlot: null,
      serverMoved: false,
    }
  }

  return {
    mode: 'edit',
    cell: 'L6',
    phase: 'staleDeferred',
    editor: fromActive,
    snapshot,
    baseVersionNumber,
    staleActive: null,
    setAside: deferred,
    setAsideSlot: 'deferred',
    serverMoved: true,
  }
}

function applyEdit(editor: EditorState, action: ResolvedEditorAction): EditorState {
  switch (action.type) {
    case 'setTitle':
      return { ...editor, title: action.value }
    case 'setOsTarget':
      return { ...editor, osTarget: action.value }
    case 'addStep':
      return { ...editor, steps: [...editor.steps, action.step] }
    case 'quickAdd':
      return { ...editor, steps: [...editor.steps, action.step] }
    case 'duplicateStep': {
      const at = editor.steps.findIndex((step) => step.key === action.key)
      if (at === -1 || action.copy === null) return editor
      return {
        ...editor,
        steps: [...editor.steps.slice(0, at + 1), action.copy, ...editor.steps.slice(at + 1)],
      }
    }
    case 'removeStep':
      return { ...editor, steps: editor.steps.filter((step) => step.key !== action.key) }
    case 'moveStep': {
      const from = editor.steps.findIndex((step) => step.key === action.key)
      if (from === -1) return editor
      return { ...editor, steps: moveStep(editor.steps, from, action.to) }
    }
    case 'patchPayload':
      return {
        ...editor,
        steps: editor.steps.map((step) =>
          step.key === action.key
            ? { ...step, payload: { ...step.payload, ...action.patch } as StepPayloadDraft }
            : step,
        ),
      }
    case 'setArgvValue':
      return {
        ...editor,
        steps: editor.steps.map((step) =>
          step.key === action.key && step.payload.module === 'command'
            ? { ...step, payload: setArgvValue(step.payload, action.argvKey, action.value) }
            : step,
        ),
      }
    case 'addArgv':
      return {
        ...editor,
        steps: editor.steps.map((step) =>
          step.key === action.key && step.payload.module === 'command'
            ? {
                ...step,
                payload: { module: 'command', argv: [...step.payload.argv, action.argv] },
              }
            : step,
        ),
      }
    case 'removeArgv':
      return {
        ...editor,
        steps: editor.steps.map((step) =>
          step.key === action.key && step.payload.module === 'command'
            ? { ...step, payload: removeArgv(step.payload, action.argvKey) }
            : step,
        ),
      }
    case 'replaceAll':
      return action.state
    case 'undoRemove':
      return editor
    default:
      return editor
  }
}

const STRUCTURAL_EDITS: ReadonlySet<ResolvedEditorAction['type']> = new Set([
  'addStep',
  'quickAdd',
  'duplicateStep',
  'moveStep',
  'replaceAll',
])

function editReducer(model: Model, action: ResolvedEditorAction): Model {
  const persist = { immediate: false, token: model.token + 1 }
  const phase = model.phase === 'staleDeferred' ? 'staleDeferred' : 'dirty'

  if (action.type === 'undoRemove') {
    const removed = model.lastRemoved
    if (removed === null) return model
    const steps = [...model.editor.steps]
    steps.splice(removed.index, 0, removed.step)
    return {
      ...model,
      phase,
      editor: { ...model.editor, steps },
      lastRemoved: null,
      persist,
      token: persist.token,
    }
  }

  if (action.type === 'removeStep') {
    const index = model.editor.steps.findIndex((step) => step.key === action.key)
    const step = model.editor.steps[index]
    return {
      ...model,
      phase,
      editor: applyEdit(model.editor, action),
      lastRemoved: step === undefined ? model.lastRemoved : { step, index },
      persist,
      token: persist.token,
    }
  }

  return {
    ...model,
    phase,
    editor: applyEdit(model.editor, action),
    lastRemoved: STRUCTURAL_EDITS.has(action.type) ? null : model.lastRemoved,
    persist,
    token: persist.token,
  }
}

function modelReducer(model: Model, action: ModelAction): Model {
  switch (action.type) {
    case 'loaded': {
      const { outcome } = action
      return {
        ...model,
        mode: outcome.mode,
        phase: outcome.phase,
        loadedAs: outcome.cell,
        editor: outcome.editor,
        snapshot: outcome.snapshot,
        baseVersionNumber: outcome.baseVersionNumber,
        staleActive: outcome.staleActive,
        setAside: outcome.setAside,
        setAsideSlot: outcome.setAsideSlot,
        serverMoved: outcome.serverMoved,
      }
    }

    case 'persistSettled':
      return model.persist?.token === action.token ? { ...model, persist: null } : model

    case 'writeRefused':
      return { ...model, storageRefused: true }

    case 'restoreStale':
      return {
        ...model,
        phase: 'dirty',
        editor: action.editor,
        staleActive: null,
        persist: { immediate: true, token: model.token + 1 },
        token: model.token + 1,
      }

    case 'deferred': {
      const editor = model.snapshot ?? model.editor
      if (action.envelope === null) {
        return { ...model, phase: 'clean', editor, staleActive: null }
      }
      return {
        ...model,
        phase: 'staleDeferred',
        editor,
        staleActive: null,
        setAside: action.envelope,
        setAsideSlot: action.stored ? 'deferred' : 'active',
      }
    }

    case 'restoreSetAside':
      return action.stored
        ? {
            ...model,
            phase: 'dirty',
            editor: action.editor,
            setAside: null,
            setAsideSlot: null,
            serverMoved: false,
          }
        : { ...model, phase: 'staleDeferred', editor: action.editor, serverMoved: false }

    case 'discardSetAside':
      return {
        ...model,
        phase:
          model.snapshot !== null && documentsDiffer(model.editor, model.snapshot, 'edit')
            ? 'dirty'
            : 'clean',
        setAside: null,
        setAsideSlot: null,
        serverMoved: false,
      }

    case 'discardChanges':
      if (model.phase !== 'dirty') return model
      return {
        ...model,
        phase: 'clean',
        editor: model.snapshot ?? model.editor,
        lastRemoved: null,
        persist: null,
      }

    case 'publishStarted':
      return { ...model, returnPhase: model.phase, phase: 'publishing' }

    case 'publishFailed':
      return { ...model, phase: model.returnPhase ?? 'dirty', returnPhase: null }

    case 'published':
      return {
        ...model,
        phase: model.returnPhase === 'staleDeferred' ? 'staleDeferred' : 'clean',
        returnPhase: null,
        editor: action.editor,
        snapshot: action.editor,
        baseVersionNumber: action.versionNumber,
        lastRemoved: null,
        persist: null,
      }

    case 'serverMoved': {
      if (model.returnPhase === 'staleDeferred') {
        return {
          ...model,
          phase: 'staleDeferred',
          returnPhase: null,
          snapshot: action.snapshot,
          baseVersionNumber: action.versionNumber,
          serverMoved: true,
          persist: { immediate: true, token: model.token + 1 },
          token: model.token + 1,
        }
      }
      if (action.staleActive !== null) {
        return {
          ...model,
          phase: 'stalePrompt',
          returnPhase: null,
          editor: action.snapshot,
          snapshot: action.snapshot,
          baseVersionNumber: action.versionNumber,
          staleActive: action.staleActive,
          serverMoved: false,
        }
      }
      const unsaved =
        model.snapshot !== null && documentsDiffer(model.editor, model.snapshot, model.mode)
      return {
        ...model,
        phase: unsaved ? 'dirty' : 'clean',
        returnPhase: null,
        editor: unsaved ? model.editor : action.snapshot,
        snapshot: action.snapshot,
        baseVersionNumber: action.versionNumber,
        staleActive: null,
        serverMoved: true,
      }
    }

    case 'deleted':
      return { ...model, phase: 'deleted', setAside: null, setAsideSlot: null, persist: null }

    case 'renamed':
      return {
        ...model,
        snapshot: model.snapshot === null ? null : { ...model.snapshot, title: action.title },
        editor: { ...model.editor, title: action.title },
      }

    case 'edit':
      return model.phase === 'loading' ||
        model.phase === 'publishing' ||
        model.phase === 'deleted' ||
        model.phase === 'stalePrompt'
        ? model
        : editReducer(model, action.action)
  }
}

function envelopeOf(model: Model, draftId: string, mode: DraftMode): DraftEnvelope {
  return {
    schema: 1,
    playbookId: draftId,
    baseVersionNumber: model.baseVersionNumber,
    savedAt: Date.now(),
    title: mode === 'create' ? model.editor.title : null,
    osTarget: model.editor.osTarget,
    steps: model.editor.steps.map((step) => ({
      payload: step.payload,
      context: step.context,
      hashId: step.hashId,
    })),
  }
}

export type PlaybookDraft = {
  phase: DraftPhase
  loadedAs: LoadCell | null
  state: EditorState
  dirty: boolean
  snapshotTitle: string
  baseVersionNumber: number | null
  staleBaseVersionNumber: number | null
  setAside: DraftEnvelope | null
  setAsideSlot: DraftSlot | null
  serverMovedWhileDeferred: boolean
  storageAvailable: boolean
  storageRefusedWrite: boolean
  lastRemoved: { step: StepDraft; index: number } | null
  dispatch(action: EditorAction): void
  restoreStaleDraft(): void
  deferStaleDraft(): void
  restoreSetAside(): void
  discardSetAside(): void
  discardChanges(): void
  onPublishStarted(): void
  onPublishFailed(): void
  onPublished(next: { steps: StepResponse[]; osTarget: string; versionNumber: number }): void
  onServerMoved(next: PlaybookResponse): void
  onRenamed(title: string): void
  onDeleted(): void
}

export function usePlaybookDraft(args: {
  mode: DraftMode
  playbookId: string | null
  server: PlaybookResponse | null
}): PlaybookDraft {
  const { mode, playbookId, server } = args
  const draftId = mode === 'create' ? NEW_PLAYBOOK_DRAFT_ID : (playbookId ?? NEW_PLAYBOOK_DRAFT_ID)

  const [model, dispatchModel] = useReducer(modelReducer, INITIAL)
  const modelRef = useRef(model)

  useEffect(() => {
    modelRef.current = model
  }, [model])

  const storageAvailable = useMemo(() => isDraftStorageAvailable(), [])

  const onWriteResult = useCallback((result: WriteResult) => {
    if (!result.stored) dispatchModel({ type: 'writeRefused' })
  }, [])

  const flush = useCallback(() => {
    flushActiveSlot(draftId, modelRef.current.setAsideSlot)
  }, [draftId])

  useEffect(() => {
    if (model.phase !== 'loading') return
    if (mode === 'edit' && server === null) return
    dispatchModel({ type: 'loaded', outcome: resolveLoad(mode, draftId, server) })
  }, [model.phase, mode, draftId, server])

  useEffect(() => {
    if (model.persist === null) return
    const envelope = envelopeOf(model, draftId, mode)
    if (model.persist.immediate) {
      const result = writeActiveSlotNow(envelope, model.setAsideSlot)
      if (result !== null) onWriteResult(result)
    } else {
      scheduleActiveWrite(envelope, model.setAsideSlot, onWriteResult)
    }
    dispatchModel({ type: 'persistSettled', token: model.persist.token })
  }, [model, draftId, mode, onWriteResult])

  useEffect(() => {
    const onVisibilityChange = (): void => {
      if (document.visibilityState === 'hidden') flush()
    }
    document.addEventListener('visibilitychange', onVisibilityChange)
    window.addEventListener('pagehide', flush)
    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange)
      window.removeEventListener('pagehide', flush)
      flush()
    }
  }, [flush])

  const dirty = model.snapshot !== null && documentsDiffer(model.editor, model.snapshot, mode)
  const armed = dirty || model.setAsideSlot === 'active'

  useEffect(() => {
    if (!armed) return
    const warn = (event: BeforeUnloadEvent): void => {
      event.preventDefault()
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [armed])

  const dispatch = useCallback((action: EditorAction) => {
    dispatchModel({ type: 'edit', action: resolveEditorAction(action, modelRef.current.editor) })
  }, [])

  const restoreStaleDraft = useCallback(() => {
    const { staleActive, snapshot } = modelRef.current
    if (staleActive === null) return
    dispatchModel({
      type: 'restoreStale',
      editor: editorFromEnvelope(staleActive, snapshot?.title ?? ''),
    })
  }, [])

  const deferStaleDraft = useCallback(() => {
    const result = moveActiveToDeferred(draftId)
    dispatchModel({ type: 'deferred', stored: result.stored, envelope: result.envelope })
  }, [draftId])

  const restoreSetAside = useCallback(() => {
    const { setAside, setAsideSlot, snapshot, baseVersionNumber } = modelRef.current
    if (setAside === null) return

    const rebased: DraftEnvelope = { ...setAside, baseVersionNumber, savedAt: Date.now() }
    const written = writeActiveSlotNow(rebased, null)
    const stored = written?.stored === true

    if (!stored) dispatchModel({ type: 'writeRefused' })
    else if (setAsideSlot === 'deferred') clearDraft(draftId, 'deferred')

    dispatchModel({
      type: 'restoreSetAside',
      stored,
      editor: editorFromEnvelope(setAside, snapshot?.title ?? ''),
    })
  }, [draftId])

  const discardSetAside = useCallback(() => {
    const { setAsideSlot } = modelRef.current
    if (setAsideSlot === 'deferred') {
      flush()
      clearDraft(draftId, 'deferred')
    } else if (setAsideSlot === 'active') {
      clearDraft(draftId, 'active')
    }
    dispatchModel({ type: 'discardSetAside' })
  }, [draftId, flush])

  const discardChanges = useCallback(() => {
    if (modelRef.current.phase !== 'dirty') return
    clearDraft(draftId, 'active')
    dispatchModel({ type: 'discardChanges' })
  }, [draftId])

  const onPublishStarted = useCallback(() => {
    flush()
    dispatchModel({ type: 'publishStarted' })
  }, [flush])

  const onPublishFailed = useCallback(() => {
    dispatchModel({ type: 'publishFailed' })
  }, [])

  const onPublished = useCallback(
    (next: { steps: StepResponse[]; osTarget: string; versionNumber: number }) => {
      const { returnPhase, setAsideSlot, editor } = modelRef.current
      if (returnPhase !== 'staleDeferred' || setAsideSlot === 'deferred') {
        clearDraft(draftId, 'active')
      }
      dispatchModel({
        type: 'published',
        versionNumber: next.versionNumber,
        editor: {
          title: editor.title,
          osTarget: asOsTarget(next.osTarget),
          steps: next.steps.map(fromStepResponse),
        },
      })
    },
    [draftId],
  )

  const onServerMoved = useCallback(
    (next: PlaybookResponse) => {
      const fromDeferred = modelRef.current.returnPhase === 'staleDeferred'
      dispatchModel({
        type: 'serverMoved',
        snapshot: editorFromServer(next),
        versionNumber: next.current_version.version_number,
        staleActive: fromDeferred ? null : readDraft(draftId, 'active'),
      })
    },
    [draftId],
  )

  const onRenamed = useCallback((title: string) => {
    dispatchModel({ type: 'renamed', title })
  }, [])

  const onDeleted = useCallback(() => {
    clearDraft(draftId, 'active')
    clearDraft(draftId, 'deferred')
    dispatchModel({ type: 'deleted' })
  }, [draftId])

  return {
    phase: model.phase,
    loadedAs: model.loadedAs,
    state: model.editor,
    dirty,
    snapshotTitle: model.snapshot?.title ?? '',
    baseVersionNumber: model.baseVersionNumber,
    staleBaseVersionNumber: model.staleActive?.baseVersionNumber ?? null,
    setAside: model.setAside,
    setAsideSlot: model.setAsideSlot,
    serverMovedWhileDeferred: model.serverMoved,
    storageAvailable,
    storageRefusedWrite: model.storageRefused,
    lastRemoved: model.lastRemoved,
    dispatch,
    restoreStaleDraft,
    deferStaleDraft,
    restoreSetAside,
    discardSetAside,
    discardChanges,
    onPublishStarted,
    onPublishFailed,
    onPublished,
    onServerMoved,
    onRenamed,
    onDeleted,
  }
}
