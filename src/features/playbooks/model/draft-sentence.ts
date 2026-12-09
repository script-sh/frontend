import type { StepResponse } from '../api/types'
import type { StepDraft } from './step-draft'
import { toPayloadJson } from './step-serialise'

export function sentenceStep(step: StepDraft, index: number): StepResponse {
  return { index, hash_id: step.key, payload: toPayloadJson(step.payload), context: {} }
}
