import { errorCopyKey } from '@/shared/lib/errors/error-copy'
import { domainFieldMessageKey } from '@/shared/lib/errors/field-errors'
import type { ApiError, FieldIssue } from '@/shared/lib/http/api-error'
import { gateStepIssues } from './gate-findings'
import { parseStepFieldPath, type StepFieldPath } from './step-field-path'

export type PlaybookFieldTarget = 'title' | 'os_target' | 'confirm_title' | 'visibility'

export type StepIssueView = {
  path: StepFieldPath
  messageKey: string | null
  message: string | null
}

export type PlaybookErrorView =
  | { kind: 'unchanged' }
  | { kind: 'form'; messageKey: string }
  | { kind: 'steps'; issues: StepIssueView[] }
  | {
      kind: 'field'
      field: PlaybookFieldTarget
      messageKey: string | null
      message: string | null
    }
  | { kind: 'forbidden' }
  | { kind: 'gone' }
  | { kind: 'notFound' }

const VALUE_ERROR_PREFIX = 'Value error, '

const STEP_COUNT_KEYS: Readonly<Record<string, string>> = {
  too_short: 'playbooks.validation.stepsRequired',
  too_long: 'playbooks.validation.stepsTooMany',
}

const FIELD_TARGETS: Readonly<Record<string, PlaybookFieldTarget>> = {
  title: 'title',
  os_target: 'os_target',
  confirm_title: 'confirm_title',
  visibility: 'visibility',
  latest_link_enabled: 'visibility',
}

export function serverFieldMessage(issue: FieldIssue): string {
  return issue.message.startsWith(VALUE_ERROR_PREFIX)
    ? issue.message.slice(VALUE_ERROR_PREFIX.length)
    : issue.message
}

function stepIssue(issue: FieldIssue, path: StepFieldPath): StepIssueView {
  if (issue.code === 'union_tag_invalid') {
    return { path, messageKey: 'playbooks.errors.unknownModule', message: null }
  }
  const messageKey = domainFieldMessageKey(issue)
  return messageKey === null
    ? { path, messageKey: null, message: serverFieldMessage(issue) }
    : { path, messageKey, message: null }
}

function validationView(error: ApiError): PlaybookErrorView {
  const steps: StepIssueView[] = []

  for (const issue of error.fields) {
    if (issue.field === 'playbook_id' || issue.field === 'version_id') return { kind: 'notFound' }

    if (issue.field === 'steps') {
      const key = STEP_COUNT_KEYS[issue.code]
      if (key !== undefined) return { kind: 'form', messageKey: key }
      continue
    }

    const target = FIELD_TARGETS[issue.field]
    if (target !== undefined) {
      const messageKey = domainFieldMessageKey(issue)
      return messageKey === null
        ? { kind: 'field', field: target, messageKey: null, message: serverFieldMessage(issue) }
        : { kind: 'field', field: target, messageKey, message: null }
    }

    const path = parseStepFieldPath(issue.field)
    if (path !== null) steps.push(stepIssue(issue, path))
  }

  return steps.length > 0
    ? { kind: 'steps', issues: steps }
    : { kind: 'form', messageKey: 'errors.validation_error' }
}

export function toPlaybookErrorView(
  error: ApiError,
  context: 'load' | 'publish' | 'mutation',
): PlaybookErrorView {
  if (error.code === 'version_unchanged') return { kind: 'unchanged' }
  if (error.status === 403) return { kind: 'forbidden' }
  if (error.status === 404) return context === 'load' ? { kind: 'notFound' } : { kind: 'gone' }
  if (error.status === 413) return { kind: 'form', messageKey: 'playbooks.publish.tooLarge' }

  if (error.code === 'step_payload_too_large') {
    return { kind: 'form', messageKey: 'playbooks.errors.stepPayloadTooLarge' }
  }
  if (error.code === 'invalid_os_target') {
    return {
      kind: 'field',
      field: 'os_target',
      messageKey: 'playbooks.errors.invalidOsTarget',
      message: null,
    }
  }
  if (error.code === 'invalid_playbook_title') {
    return {
      kind: 'field',
      field: 'title',
      messageKey: 'playbooks.errors.invalidPlaybookTitle',
      message: null,
    }
  }
  if (error.code === 'confirmation_mismatch') {
    return {
      kind: 'field',
      field: 'confirm_title',
      messageKey: 'playbooks.errors.confirmationMismatch',
      message: null,
    }
  }
  if (error.code === 'validation_error') return validationView(error)
  if (error.code === 'gate_failed' || error.code === 'policy_violation') {
    const issues = gateStepIssues(error.fields)
    if (issues.length > 0) return { kind: 'steps', issues }
    return {
      kind: 'form',
      messageKey:
        error.code === 'gate_failed'
          ? 'playbooks.publish.gateFailed'
          : 'playbooks.publish.policyViolation',
    }
  }
  if (error.code === 'timeout' && context === 'publish') {
    return { kind: 'form', messageKey: 'playbooks.publish.timeout' }
  }

  return { kind: 'form', messageKey: errorCopyKey(error, 'generic') }
}

export function stepIssueKey(
  stepIndex: number,
  field: string | null,
  argvIndex: number | null,
): string {
  const base = `${stepIndex}:${field ?? ''}`
  return argvIndex === null ? base : `${base}:${argvIndex}`
}

export function indexStepIssues(
  issues: readonly StepIssueView[],
): ReadonlyMap<string, StepIssueView> {
  return new Map(
    issues.map((issue) => [
      stepIssueKey(issue.path.stepIndex, issue.path.field, issue.path.argvIndex),
      issue,
    ]),
  )
}

export function firstErroredStepIndex(issues: readonly StepIssueView[]): number | null {
  return issues.reduce<number | null>(
    (lowest, issue) =>
      lowest === null || issue.path.stepIndex < lowest ? issue.path.stepIndex : lowest,
    null,
  )
}
