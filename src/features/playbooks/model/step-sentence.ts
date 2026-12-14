import type { StepResponse } from '../api/types'
import { describeStep } from './describe-step'

export type SentenceKey =
  | 'packageInstall'
  | 'packageInstallVersion'
  | 'packageLatest'
  | 'packagePurge'
  | 'packageRemove'
  | 'directoryCreate'
  | 'directoryDelete'
  | 'command'
  | 'rawShell'
  | 'fileWrite'
  | 'fileDelete'
  | 'lineSet'
  | 'lineRemove'
  | 'service'
  | 'userCreate'
  | 'userDelete'
  | 'groupCreate'
  | 'groupDelete'
  | 'download'
  | 'sysctl'
  | 'cronAdd'
  | 'cronRemove'
  | 'assert'
  | 'template'

export type StepSentence = { key: SentenceKey; values: Record<string, string> }

function presence(present: boolean, yes: SentenceKey, no: SentenceKey): SentenceKey {
  return present ? yes : no
}

function packageKey(payload: { state: string; version?: string | null | undefined }): SentenceKey {
  if (payload.state === 'latest') return 'packageLatest'
  if (payload.state === 'purged') return 'packagePurge'
  if (payload.state === 'present') {
    return payload.version ? 'packageInstallVersion' : 'packageInstall'
  }
  return 'packageRemove'
}

export function stepSentence(step: StepResponse): StepSentence {
  const payload = step.payload
  switch (payload.module) {
    case 'package':
      return {
        key: packageKey(payload),
        values: { name: payload.name, version: payload.version ?? '' },
      }
    case 'directory':
      return {
        key: presence(payload.state === 'present', 'directoryCreate', 'directoryDelete'),
        values: { path: payload.path },
      }
    case 'command':
      return { key: 'command', values: { command: describeStep(step) } }
    case 'raw_shell':
      return { key: 'rawShell', values: { line: describeStep(step) } }
    case 'file':
      return {
        key: presence(payload.state === 'present', 'fileWrite', 'fileDelete'),
        values: { path: payload.path },
      }
    case 'line_in_file':
      return {
        key: presence(payload.state === 'present', 'lineSet', 'lineRemove'),
        values: { line: payload.line, path: payload.path },
      }
    case 'service':
      return {
        key: 'service',
        values: {
          name: payload.name,
          state: payload.state ?? 'none',
          enabled: payload.enabled == null ? 'none' : payload.enabled ? 'yes' : 'no',
        },
      }
    case 'user':
      return {
        key: presence(payload.state === 'present', 'userCreate', 'userDelete'),
        values: { name: payload.name },
      }
    case 'group':
      return {
        key: presence(payload.state === 'present', 'groupCreate', 'groupDelete'),
        values: { name: payload.name },
      }
    case 'download':
      return { key: 'download', values: { url: payload.url, path: payload.path } }
    case 'sysctl':
      return { key: 'sysctl', values: { key: payload.key, value: payload.value } }
    case 'cron':
      return payload.state === 'present'
        ? {
            key: 'cronAdd',
            values: { command: payload.command, schedule: payload.schedule, user: payload.user },
          }
        : { key: 'cronRemove', values: { name: payload.name } }
    case 'assert':
      return { key: 'assert', values: {} }
    case 'template':
      return { key: 'template', values: { path: payload.path } }
  }
}
