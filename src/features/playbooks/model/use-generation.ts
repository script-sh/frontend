import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useCallback, useState } from 'react'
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
  | { status: 'blocked'; reason: 'noTarget' | 'draftInvalid' }
  | {
      status: 'done'
      stepCount: number
      findings: GateFindingJson[]
      previous: EditorState
    }
  | { status: 'error'; error: ApiError }

export type Generation = {
  status: GenerationStatus | undefined
  state: GenerationState
  chat: ChatTurn[]
  generate(description: string): void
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
  const status = useQuery(generationStatusQueryOptions(workspace)).data

  const generate = useCallback(
    (description: string) => {
      const previous = draft.state
      const targets = previous.targets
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
      const asked = description.trim()
      setState({ status: 'generating' })
      void postGenerate({
        description: asked,
        targets,
        ...(steps.length === 0 ? {} : { steps }),
        ...(chat.length === 0 ? {} : { history: historyRequest(chat) }),
        ...(workspace === null || workspace === undefined ? {} : { workspace_id: workspace }),
      }).then(
        (answer) => {
          setChat(withExchange(chat, asked, assistantReply(answer.notes, answer.steps.length)))
          draft.dispatch({ type: 'replaceAll', state: generatedState(previous, targets, answer) })
          setState({
            status: 'done',
            stepCount: answer.steps.length,
            findings: answer.ok ? [] : answer.findings,
            previous,
          })
          queryClient.setQueryData<GenerationStatus>(
            queryKeys.generation(workspace ?? null),
            (known) => withRemaining(known, answer.remaining),
          )
        },
        (cause: unknown) => {
          setState({ status: 'error', error: ApiError.is(cause) ? cause : normalizeThrown(cause) })
          void queryClient.invalidateQueries({ queryKey: queryKeys.generation(workspace ?? null) })
        },
      )
    },
    [chat, draft, mode, queryClient, workspace],
  )

  const undo = useCallback(() => {
    if (state.status !== 'done') return
    draft.dispatch({ type: 'replaceAll', state: state.previous })
    setChat((current) => withoutLastExchange(current))
    setState({ status: 'idle' })
  }, [draft, state])

  const newChat = useCallback(() => setChat([]), [])

  return { status, state, chat, generate, undo, newChat }
}
