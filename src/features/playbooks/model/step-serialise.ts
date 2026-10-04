import type {
  NewPlaybookRequest,
  NewVersionRequest,
  OsTargetValue,
  StepPayloadJson,
  StepRequest,
  StepResponse,
} from '../api/types'
import { newArgvDraft, type StepDraft, type StepPayloadDraft } from './step-draft'

export function toPayloadJson(payload: StepPayloadDraft): StepPayloadJson {
  switch (payload.module) {
    case 'package':
      return { module: 'package', name: payload.name, state: payload.state }
    case 'directory':
      return {
        module: 'directory',
        path: payload.path,
        state: payload.state,
        ...(payload.mode === '' ? {} : { mode: payload.mode }),
        ...(payload.owner === '' ? {} : { owner: payload.owner }),
      }
    case 'command':
      return { module: 'command', argv: payload.argv.map((argument) => argument.value) }
    case 'raw_shell':
      return { module: 'raw_shell', script: payload.script }
  }
}

function hasContext(context: StepDraft['context']): boolean {
  return context !== null && Object.values(context).some((value) => value !== undefined)
}

export function toStepRequest(step: StepDraft): StepRequest {
  return {
    payload: toPayloadJson(step.payload),
    ...(hasContext(step.context) && step.context !== null ? { context: step.context } : {}),
  }
}

export function fromPayloadJson(payload: StepPayloadJson): StepPayloadDraft {
  switch (payload.module) {
    case 'package':
      return { module: 'package', name: payload.name, state: payload.state }
    case 'directory':
      return {
        module: 'directory',
        path: payload.path,
        state: payload.state,
        mode: payload.mode ?? '',
        owner: payload.owner ?? '',
      }
    case 'command':
      return { module: 'command', argv: payload.argv.map((value) => newArgvDraft(value)) }
    case 'raw_shell':
      return { module: 'raw_shell', script: payload.script }
  }
}

export function fromStepResponse(step: StepResponse): StepDraft {
  return {
    key: crypto.randomUUID(),
    payload: fromPayloadJson(step.payload),
    context: hasContext(step.context) ? step.context : null,
    hashId: step.hash_id,
  }
}

export function toNewPlaybookRequest(state: {
  title: string
  osTarget: OsTargetValue
  steps: readonly StepDraft[]
}): NewPlaybookRequest {
  return {
    title: state.title.trim(),
    os_target: state.osTarget,
    steps: state.steps.map(toStepRequest),
  }
}

export function toNewVersionRequest(state: {
  osTarget: OsTargetValue
  steps: readonly StepDraft[]
}): NewVersionRequest {
  return { steps: state.steps.map(toStepRequest), os_target: state.osTarget }
}
