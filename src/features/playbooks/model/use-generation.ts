import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useCallback, useEffect, useRef, useState } from 'react'
import { ApiError } from '@/shared/lib/http/api-error'
import { normalizeThrown } from '@/shared/lib/http/normalize-error'
import { queryKeys } from '@/shared/lib/query/query-keys'
import { postGenerate } from '../api/generate'
import type { GateFindingJson, GenerationStatus } from '../api/types'
import {
  assistantReply,
  type ChatTurn,
  historyRequest,
  withExchange,
  withoutLastExchange,
} from './chat'
import { generatedState } from './generated-draft'
import { withRemaining } from './generation-status'
import { generationStatusQueryOptions } from './queries'
import { validateEditorState } from './schemas'
import type { EditorState } from './step-draft'
import { toNewVersionRequest } from './step-serialise'
import type { DraftMode, PlaybookDraft } from './use-playbook-draft'

export type GenerationState =
  | { status: 'idle' }
  | { status: 'generating' }
  | { status: 'blocked'; reason: 'noTarget' | 'draftInvalid' | 'draftChanged' }
  | {
      status: 'done'
      stepCount: number
      findings: GateFindingJson[]
      previous: EditorState
      result: EditorState
    }
  | { status: 'error'; error: ApiError }

export type Generation = {
  status: GenerationStatus | undefined
  state: GenerationState
  chat: ChatTurn[]
  canUndo: boolean
  generate(description: string): void
  cancel(): void
  undo(): void
  newChat(): void
}

export function useGeneration(args: {
  mode: DraftMode
  draft: PlaybookDraft
  workspace: string | null | undefined
}): Generation {
  const { mode, draft, workspace } = args
  const queryClient = useQueryClient()
  const [state, setState] = useState<GenerationState>({ status: 'idle' })
  const [chat, setChat] = useState<ChatTurn[]>([])
  const { data: status } = useQuery(generationStatusQueryOptions(workspace))
  const active = useRef<AbortController | null>(null)
  const latest = useRef({ draft: draft.state, workspace })
  const draftState = draft.state

  useEffect(() => {
    latest.current = { draft: draftState, workspace }
  }, [draftState, workspace])

  useEffect(
    () => () => {
      active.current?.abort()
      active.current = null
    },
    [],
  )

  const generate = useCallback(
    (description: string) => {
      const asked = description.trim()
      if (asked === '' || active.current !== null || draft.phase === 'loading') return
      const previous = draft.state
      const { targets } = previous
      if (targets.length === 0) {
        setState({ status: 'blocked', reason: 'noTarget' })
        return
      }
      const stepIssues = validateEditorState(previous, mode).filter((issue) =>
        issue.field.startsWith('steps'),
      )
      if (previous.steps.length > 0 && stepIssues.length > 0) {
        setState({ status: 'blocked', reason: 'draftInvalid' })
        return
      }

      const { steps } = toNewVersionRequest({ targets, steps: previous.steps })
      const controller = new AbortController()
      active.current = controller
      setState({ status: 'generating' })
      void postGenerate(
        {
          description: asked,
          targets,
          ...(steps.length === 0 ? {} : { steps }),
          ...(chat.length === 0 ? {} : { history: historyRequest(chat) }),
          ...(workspace === null || workspace === undefined ? {} : { workspace_id: workspace }),
        },
        controller.signal,
      ).then(
        (answer) => {
          if (active.current !== controller) return
          active.current = null
          queryClient.setQueryData<GenerationStatus>(
            queryKeys.generation(workspace ?? null),
            (known) => withRemaining(known, answer.remaining),
          )
          if (latest.current.draft !== previous || latest.current.workspace !== workspace) {
            setState({ status: 'blocked', reason: 'draftChanged' })
            return
          }
          const result = generatedState(previous, targets, answer)
          setChat(withExchange(chat, asked, assistantReply(answer.notes, answer.steps.length)))
          draft.dispatch({ type: 'replaceAll', state: result })
          setState({
            status: 'done',
            stepCount: answer.steps.length,
            findings: answer.ok ? [] : answer.findings,
            previous,
            result,
          })
        },
        (cause: unknown) => {
          if (active.current !== controller) return
          active.current = null
          setState({ status: 'error', error: ApiError.is(cause) ? cause : normalizeThrown(cause) })
          void queryClient.invalidateQueries({ queryKey: queryKeys.generation(workspace ?? null) })
        },
      )
    },
    [chat, draft, mode, queryClient, workspace],
  )

  const cancel = useCallback(() => {
    if (active.current !== null) {
      active.current.abort()
      active.current = null
      void queryClient.invalidateQueries({ queryKey: queryKeys.generation(workspace ?? null) })
    }
    setState({ status: 'idle' })
  }, [queryClient, workspace])

  const canUndo = state.status === 'done' && state.result === draftState
  const undo = useCallback(() => {
    if (state.status !== 'done' || !canUndo) return
    draft.dispatch({ type: 'replaceAll', state: state.previous })
    setChat((current) => withoutLastExchange(current))
    setState({ status: 'idle' })
  }, [canUndo, draft, state])

  const newChat = useCallback(() => setChat([]), [])

  return { status, state, chat, canUndo, generate, cancel, undo, newChat }
}
