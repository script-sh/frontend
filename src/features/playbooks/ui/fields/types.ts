import type { StepPayloadDraft } from '../../model/step-draft'

export type StepFieldProps<T extends StepPayloadDraft> = {
  payload: T
  errorFor(field: string, argvIndex?: number): string | undefined
  onPatch(patch: Partial<T>): void
}
