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
    case 'file':
      return {
        module: 'file',
        path: payload.path,
        content: payload.content,
        state: payload.state,
        mode: payload.mode === '' ? '0644' : payload.mode,
        ...(payload.owner === '' ? {} : { owner: payload.owner }),
      }
    case 'line_in_file':
      return {
        module: 'line_in_file',
        path: payload.path,
        line: payload.line,
        state: payload.state,
      }
    case 'service':
      return {
        module: 'service',
        name: payload.name,
        ...(payload.state === '' ? {} : { state: payload.state }),
        ...(payload.enabled === '' ? {} : { enabled: payload.enabled === 'enabled' }),
      }
    case 'user':
      return {
        module: 'user',
        name: payload.name,
        state: payload.state,
        system: payload.system,
        ...(payload.shell === '' ? {} : { shell: payload.shell }),
        ...(payload.home === '' ? {} : { home: payload.home }),
        ...(splitGroups(payload.groups).length === 0
          ? {}
          : { groups: splitGroups(payload.groups) }),
      }
    case 'download':
      return {
        module: 'download',
        url: payload.url.trim(),
        path: payload.path,
        sha256: payload.sha256.trim().toLowerCase(),
        mode: payload.mode === '' ? '0644' : payload.mode,
        ...(payload.owner === '' ? {} : { owner: payload.owner }),
      }
    case 'sysctl':
      return { module: 'sysctl', key: payload.key.trim(), value: payload.value.trim() }
  }
}

export function splitGroups(groups: string): string[] {
  return groups
    .split(/[\s,]+/)
    .map((group) => group.trim())
    .filter((group) => group.length > 0)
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
    case 'file':
      return {
        module: 'file',
        path: payload.path,
        content: payload.content,
        state: payload.state,
        mode: payload.mode,
        owner: payload.owner ?? '',
      }
    case 'line_in_file':
      return {
        module: 'line_in_file',
        path: payload.path,
        line: payload.line,
        state: payload.state,
      }
    case 'service':
      return {
        module: 'service',
        name: payload.name,
        state: payload.state ?? '',
        enabled: payload.enabled === true ? 'enabled' : payload.enabled === false ? 'disabled' : '',
      }
    case 'user':
      return {
        module: 'user',
        name: payload.name,
        state: payload.state,
        system: payload.system,
        shell: payload.shell ?? '',
        home: payload.home ?? '',
        groups: (payload.groups ?? []).join(', '),
      }
    case 'download':
      return {
        module: 'download',
        url: payload.url,
        path: payload.path,
        sha256: payload.sha256,
        mode: payload.mode,
        owner: payload.owner ?? '',
      }
    case 'sysctl':
      return { module: 'sysctl', key: payload.key, value: payload.value }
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
