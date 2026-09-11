import type { FieldValues, Path, UseFormSetError } from 'react-hook-form'
import type { ApiError, FieldIssue } from '@/shared/lib/http/api-error'

const DOMAIN_FIELD_KEYS: Readonly<Record<string, string>> = {
  invalid_email: 'errors.invalid_email',
  invalid_username: 'errors.invalid_username',
  weak_password: 'errors.weak_password',
  email_already_taken: 'errors.email_already_taken',
  username_already_taken: 'errors.username_already_taken',
  username_retired: 'errors.username_retired',
}

function resolveFieldMessageKey(issue: FieldIssue): string {
  const domainKey = DOMAIN_FIELD_KEYS[issue.code]
  if (domainKey) return domainKey
  if (issue.field === 'email') return 'errors.invalid_email'
  if (issue.field === 'password' && issue.code === 'string_too_short') {
    return 'validation.password_too_short'
  }
  return 'errors.validation_error_field'
}

export function applyFieldErrors<T extends FieldValues>(
  error: ApiError,
  setError: UseFormSetError<T>,
  allowed: readonly Path<T>[],
): { handled: boolean } {
  let handled = false
  for (const issue of error.fields) {
    if (!allowed.includes(issue.field as Path<T>)) continue
    setError(issue.field as Path<T>, { type: 'server', message: resolveFieldMessageKey(issue) })
    handled = true
  }
  return { handled }
}
