import type { GenerateResponse, OsTargetValue } from '../api/types'
import { draftsOf } from './playbook-export'
import type { EditorState } from './step-draft'

export function generatedState(
  current: EditorState,
  osTarget: OsTargetValue,
  answer: GenerateResponse,
): EditorState {
  return {
    title: current.title.trim().length > 0 ? current.title : answer.title,
    osTarget,
    steps: draftsOf(
      answer.steps.map((step) =>
        step.context === null
          ? { payload: step.payload }
          : { payload: step.payload, context: step.context },
      ),
    ),
  }
}
