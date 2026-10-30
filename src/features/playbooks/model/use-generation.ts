import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useCallback, useState } from 'react'
import { ApiError } from '@/shared/lib/http/api-error'
import { normalizeThrown } from '@/shared/lib/http/normalize-error'
import { queryKeys } from '@/shared/lib/query/query-keys'
import { getGenerationStatus, postGenerate } from '../api/generate'
import type { GateFindingJson, GenerationStatus } from '../api/types'
import { generatedState } from './generated-draft'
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
      notes: string[]
      findings: GateFindingJson[]
      previous: EditorState
    }
  | { status: 'error'; error: ApiError }

export type Generation = {
  status: GenerationStatus | undefined
  state: GenerationState
  generate(description: string): void
  undo(): void
}

export function useGeneration(args: { mode: DraftMode; draft: PlaybookDraft }): Generation {
  const { mode, draft } = args
  const queryClient = useQueryClient()
  const [state, setState] = useState<GenerationState>({ status: 'idle' })
  const status = useQuery<GenerationStatus, ApiError>({
    queryKey: queryKeys.generation,
    queryFn: getGenerationStatus,
    staleTime: 60_000,
  }).data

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
      setState({ status: 'generating' })
      void postGenerate({
        description: description.trim(),
        os_target: osTarget,
        ...(steps.length === 0 ? {} : { steps }),
      }).then(
        (answer) => {
          draft.dispatch({ type: 'replaceAll', state: generatedState(previous, osTarget, answer) })
          setState({
            status: 'done',
            stepCount: answer.steps.length,
            notes: answer.notes,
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
    [draft, mode, queryClient],
  )

  const undo = useCallback(() => {
    if (state.status !== 'done') return
    draft.dispatch({ type: 'replaceAll', state: state.previous })
    setState({ status: 'idle' })
  }, [draft, state])

  return { status, state, generate, undo }
}
