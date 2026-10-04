import type { FieldIssue } from '@/shared/lib/http/api-error'

const DOMAIN_FIELD_KEYS: Readonly<Record<string, string>> = {
  invalid_email: 'errors.invalid_email',
  invalid_username: 'errors.invalid_username',
  weak_password: 'errors.weak_password',
  email_already_taken: 'errors.email_already_taken',
  username_already_taken: 'errors.username_already_taken',
  username_retired: 'errors.username_retired',
  username_reserved: 'errors.username_reserved',
}

export function domainFieldMessageKey(issue: FieldIssue): string | null {
  return DOMAIN_FIELD_KEYS[issue.code] ?? null
}
