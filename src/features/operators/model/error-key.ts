import { errorCopyKey } from '@/shared/lib/errors/error-copy'
import type { ApiError } from '@/shared/lib/http/api-error'

const OWN_CODES = new Set([
  'operator_name_taken',
  'operator_limit',
  'key_limit',
  'operator_not_paused',
  'operator_revoked',
  'operator_not_found',
  'operator_key_not_found',
])

export type FormField = 'name' | 'capabilities' | 'selector' | 'playbook_ids' | 'limits'

const FIELDS: readonly FormField[] = ['name', 'capabilities', 'selector', 'playbook_ids', 'limits']

export function operatorErrorKey(error: ApiError): string {
  if (OWN_CODES.has(error.code)) return `operators.errors.${error.code}`
  if (error.status === 403) return 'operators.errors.forbidden'
  return errorCopyKey(error, 'generic')
}

export function fieldErrors(error: ApiError | null): Partial<Record<FormField, string>> {
  if (error === null) return {}
  if (error.code === 'operator_name_taken') return { name: 'operators.errors.operator_name_taken' }
  const found: Partial<Record<FormField, string>> = {}
  for (const issue of error.fields) {
    const field = FIELDS.find((name) => issue.field === name || issue.field.startsWith(`${name}.`))
    if (field !== undefined && found[field] === undefined) found[field] = issue.message
  }
  return found
}

export function refetches(error: ApiError): boolean {
  return (
    error.code === 'operator_not_paused' ||
    error.code === 'operator_revoked' ||
    error.code === 'operator_not_found' ||
    error.code === 'operator_key_not_found'
  )
}
