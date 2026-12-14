import type { OsTargetValue, StepContextJson } from '../api/types'

export type StepModule =
  | 'package'
  | 'directory'
  | 'command'
  | 'raw_shell'
  | 'file'
  | 'line_in_file'
  | 'service'
  | 'user'
  | 'download'
  | 'sysctl'
  | 'group'
  | 'assert'
  | 'cron'
  | 'template'

export type ArgvDraft = { key: string; value: string }

export type PackageStateDraft = 'present' | 'absent' | 'latest' | 'purged'
export type PackageDraft = {
  module: 'package'
  name: string
  state: PackageStateDraft
  version: string
}
export type DirectoryDraft = {
  module: 'directory'
  path: string
  state: 'present' | 'absent'
  mode: string
  owner: string
}
export type CommandDraft = { module: 'command'; argv: ArgvDraft[] }
export type RawShellDraft = { module: 'raw_shell'; script: string }
export type FileDraft = {
  module: 'file'
  path: string
  content: string
  state: 'present' | 'absent'
  mode: string
  owner: string
}
export type LineInFileDraft = {
  module: 'line_in_file'
  path: string
  line: string
  state: 'present' | 'absent'
}
export type ServiceStateDraft = '' | 'started' | 'stopped' | 'restarted' | 'reloaded'
export type ServiceEnabledDraft = '' | 'enabled' | 'disabled'
export type ServiceDraft = {
  module: 'service'
  name: string
  state: ServiceStateDraft
  enabled: ServiceEnabledDraft
}
export type UserDraft = {
  module: 'user'
  name: string
  state: 'present' | 'absent'
  system: boolean
  shell: string
  home: string
  groups: string
}
export type DownloadDraft = {
  module: 'download'
  url: string
  path: string
  sha256: string
  mode: string
  owner: string
}
export type SysctlDraft = { module: 'sysctl'; key: string; value: string }
export type GroupDraft = {
  module: 'group'
  name: string
  state: 'present' | 'absent'
  system: boolean
}
export type AssertDraft = {
  module: 'assert'
  arch: string
  commands: string
  minFreeMb: string
  path: string
  minMemoryMb: string
}
export type CronDraft = {
  module: 'cron'
  name: string
  schedule: string
  command: string
  user: string
  state: 'present' | 'absent'
}
export type TemplateDraft = {
  module: 'template'
  path: string
  content: string
  mode: string
  owner: string
}
export type StepPayloadDraft =
  | PackageDraft
  | DirectoryDraft
  | CommandDraft
  | RawShellDraft
  | FileDraft
  | LineInFileDraft
  | ServiceDraft
  | UserDraft
  | DownloadDraft
  | SysctlDraft
  | GroupDraft
  | AssertDraft
  | CronDraft
  | TemplateDraft

export type StepDraft = {
  key: string
  payload: StepPayloadDraft
  context: StepContextJson | null
  hashId: string | null
}

export const STEP_MODULES: readonly StepModule[] = [
  'assert',
  'package',
  'directory',
  'file',
  'template',
  'line_in_file',
  'service',
  'user',
  'group',
  'cron',
  'download',
  'sysctl',
  'command',
  'raw_shell',
]

function freshKey(): string {
  return crypto.randomUUID()
}

export function newArgvDraft(value = ''): ArgvDraft {
  return { key: freshKey(), value }
}

export function emptyPayload(module: StepModule): StepPayloadDraft {
  switch (module) {
    case 'package':
      return { module: 'package', name: '', state: 'present', version: '' }
    case 'directory':
      return { module: 'directory', path: '', state: 'present', mode: '', owner: '' }
    case 'command':
      return { module: 'command', argv: [newArgvDraft()] }
    case 'raw_shell':
      return { module: 'raw_shell', script: '' }
    case 'file':
      return { module: 'file', path: '', content: '', state: 'present', mode: '0644', owner: '' }
    case 'line_in_file':
      return { module: 'line_in_file', path: '', line: '', state: 'present' }
    case 'service':
      return { module: 'service', name: '', state: 'started', enabled: 'enabled' }
    case 'user':
      return {
        module: 'user',
        name: '',
        state: 'present',
        system: false,
        shell: '',
        home: '',
        groups: '',
      }
    case 'download':
      return { module: 'download', url: '', path: '', sha256: '', mode: '0644', owner: '' }
    case 'sysctl':
      return { module: 'sysctl', key: '', value: '' }
    case 'group':
      return { module: 'group', name: '', state: 'present', system: false }
    case 'assert':
      return { module: 'assert', arch: '', commands: '', minFreeMb: '', path: '/', minMemoryMb: '' }
    case 'cron':
      return {
        module: 'cron',
        name: '',
        schedule: '@daily',
        command: '',
        user: 'root',
        state: 'present',
      }
    case 'template':
      return { module: 'template', path: '', content: '', mode: '0644', owner: '' }
  }
}

export function newStepDraft(module: StepModule): StepDraft {
  return { key: freshKey(), payload: emptyPayload(module), context: null, hashId: null }
}

export function withFreshKeys(payload: StepPayloadDraft): StepPayloadDraft {
  return payload.module === 'command'
    ? { module: 'command', argv: payload.argv.map((argument) => newArgvDraft(argument.value)) }
    : { ...payload }
}

export function duplicateStepDraft(step: StepDraft): StepDraft {
  return {
    key: freshKey(),
    payload: withFreshKeys(step.payload),
    context: step.context === null ? null : { ...step.context },
    hashId: step.hashId,
  }
}

export function moveStep(steps: readonly StepDraft[], from: number, to: number): StepDraft[] {
  const moved = steps[from]
  if (moved === undefined || to < 0 || to >= steps.length) return [...steps]
  const rest = steps.filter((_, index) => index !== from)
  return [...rest.slice(0, to), moved, ...rest.slice(to)]
}

export function removeArgv(payload: CommandDraft, argvKey: string): CommandDraft {
  return { module: 'command', argv: payload.argv.filter((argument) => argument.key !== argvKey) }
}

export function setArgvValue(payload: CommandDraft, argvKey: string, value: string): CommandDraft {
  return {
    module: 'command',
    argv: payload.argv.map((argument) =>
      argument.key === argvKey ? { key: argument.key, value } : argument,
    ),
  }
}

export type EditorState = {
  title: string
  targets: OsTargetValue[]
  steps: StepDraft[]
}

function sameArgv(left: readonly ArgvDraft[], right: readonly ArgvDraft[]): boolean {
  return (
    left.length === right.length &&
    left.every((argument, index) => argument.value === right[index]?.value)
  )
}

export function sameStepPayload(left: StepPayloadDraft, right: StepPayloadDraft): boolean {
  if (left.module !== right.module) return false
  switch (left.module) {
    case 'package':
      return (
        right.module === 'package' &&
        left.name === right.name &&
        left.state === right.state &&
        left.version === right.version
      )
    case 'directory':
      return (
        right.module === 'directory' &&
        left.path === right.path &&
        left.state === right.state &&
        left.mode === right.mode &&
        left.owner === right.owner
      )
    case 'command':
      return right.module === 'command' && sameArgv(left.argv, right.argv)
    case 'raw_shell':
      return right.module === 'raw_shell' && left.script === right.script
    default:
      return sameFlatFields(left, right)
  }
}

function sameFlatFields(left: object, right: object): boolean {
  const leftEntries = Object.entries(left)
  const rightRecord = new Map(Object.entries(right))
  return (
    leftEntries.length === rightRecord.size &&
    leftEntries.every(([key, value]) => rightRecord.has(key) && rightRecord.get(key) === value)
  )
}

function sameContext(left: StepContextJson | null, right: StepContextJson | null): boolean {
  if (left === null || right === null) return left === right
  const leftKeys = Object.keys(left)
  const rightKeys = Object.keys(right)
  return (
    leftKeys.length === rightKeys.length &&
    leftKeys.every(
      (key) =>
        JSON.stringify(left[key as keyof StepContextJson]) ===
        JSON.stringify(right[key as keyof StepContextJson]),
    )
  )
}

export function sameSteps(left: readonly StepDraft[], right: readonly StepDraft[]): boolean {
  return (
    left.length === right.length &&
    left.every((step, index) => {
      const other = right[index]
      return (
        other !== undefined &&
        step.hashId === other.hashId &&
        sameStepPayload(step.payload, other.payload) &&
        sameContext(step.context, other.context)
      )
    })
  )
}
