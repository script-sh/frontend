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

export function useGeneration(args: { mode: DraftMode; draft: PlaybookDraft }): Generation {
  const { mode, draft } = args
  const queryClient = useQueryClient()
  const [state, setState] = useState<GenerationState>({ status: 'idle' })
  const [chat, setChat] = useState<ChatTurn[]>([])
  const status = useQuery(generationStatusQueryOptions()).data

  const generate = useCallback(
    (description: string) => {
      const previous = draft.state
      const osTarget = previous.osTarget
      if (osTarget === null) {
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

      const { steps } = toNewVersionRequest({ osTarget, steps: previous.steps })
      const asked = description.trim()
      setState({ status: 'generating' })
      void postGenerate({
        description: asked,
        os_target: osTarget,
        ...(steps.length === 0 ? {} : { steps }),
        ...(chat.length === 0 ? {} : { history: historyRequest(chat) }),
      }).then(
        (answer) => {
          setChat(withExchange(chat, asked, assistantReply(answer.notes, answer.steps.length)))
          draft.dispatch({ type: 'replaceAll', state: generatedState(previous, osTarget, answer) })
          setState({
            status: 'done',
            stepCount: answer.steps.length,
            findings: answer.ok ? [] : answer.findings,
            previous,
          })
          queryClient.setQueryData<GenerationStatus>(queryKeys.generation, (known) =>
            known === undefined ? known : { ...known, used: known.daily_limit - answer.remaining },
          )
        },
        (cause: unknown) => {
          setState({ status: 'error', error: ApiError.is(cause) ? cause : normalizeThrown(cause) })
          void queryClient.invalidateQueries({ queryKey: queryKeys.generation })
        },
      )
    },
    [chat, draft, mode, queryClient],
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
