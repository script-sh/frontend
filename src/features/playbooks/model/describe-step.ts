import type { StepResponse } from '../api/types'
import type { StepDraft } from './step-draft'

export const STEP_SUMMARY_LIMIT = 60

function firstNonEmptyLine(script: string): string {
  return script.split('\n').find((line) => line.trim() !== '') ?? ''
}

function shellWord(argument: string): string {
  return argument === '' || /\s/.test(argument) ? `'${argument}'` : argument
}

export function describeStep(step: StepDraft | StepResponse): string {
  const payload = step.payload
  switch (payload.module) {
    case 'package':
      return payload.name
    case 'directory':
      return payload.path
    case 'command':
      return payload.argv
        .map((argument) => (typeof argument === 'string' ? argument : argument.value))
        .map(shellWord)
        .join(' ')
    case 'raw_shell':
      return firstNonEmptyLine(payload.script)
    case 'file':
    case 'line_in_file':
    case 'download':
    case 'template':
      return payload.path
    case 'service':
    case 'user':
    case 'group':
      return payload.name
    case 'cron':
      return `${payload.schedule} ${payload.name}`
    case 'assert':
      return 'preconditions'
    case 'sysctl':
      return payload.value === '' ? payload.key : `${payload.key} = ${payload.value}`
  }
}

export function truncateSummary(summary: string): string {
  return summary.length > STEP_SUMMARY_LIMIT ? `${summary.slice(0, STEP_SUMMARY_LIMIT)}…` : summary
}
