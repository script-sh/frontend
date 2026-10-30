import type { FieldIssue } from '@/shared/lib/http/api-error'
import type { StepIssueView } from './playbook-error'

export type GateFinding = {
  stepIndex: number | null
  field: string | null
  argvIndex: number | null
  code: string
  message: string
}

const STEP_PATH = /^steps\.(\d+)(?:\.(.+))?$/
const ARGV_PATH = /^argv\.(\d+)$/

export function readGateFinding(issue: FieldIssue): GateFinding {
  const base = { code: issue.code, message: issue.message }
  const matched = STEP_PATH.exec(issue.field)
  if (matched === null) return { ...base, stepIndex: null, field: null, argvIndex: null }

  const stepIndex = Number(matched[1])
  const rest = matched[2] ?? null
  const argv = rest === null ? null : ARGV_PATH.exec(rest)
  if (argv !== null) return { ...base, stepIndex, field: 'argv', argvIndex: Number(argv[1]) }
  return { ...base, stepIndex, field: rest, argvIndex: null }
}

export function gateStepIssues(issues: readonly FieldIssue[]): StepIssueView[] {
  return issues.map(readGateFinding).flatMap((finding) =>
    finding.stepIndex === null
      ? []
      : [
          {
            path: {
              stepIndex: finding.stepIndex,
              module: null,
              field: finding.field,
              argvIndex: finding.argvIndex,
            },
            messageKey: null,
            message: finding.message,
          },
        ],
  )
}
