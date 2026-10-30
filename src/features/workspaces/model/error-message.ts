import { errorCopyKey } from '@/shared/lib/errors/error-copy'
import type { ApiError } from '@/shared/lib/http/api-error'

const OWN_CODES = new Set([
  'last_owner',
  'sole_owner',
  'already_member',
  'invitation_limit',
  'workspace_limit',
  'personal_workspace',
  'invitation_mismatch',
  'invitation_not_found',
  'invalid_workspace_name',
  'invalid_email',
])

export function workspaceErrorKey(error: ApiError): string {
  if (OWN_CODES.has(error.code)) return `workspaces.errors.${error.code}`
  if (error.status === 403) return 'workspaces.errors.forbidden'
  return errorCopyKey(error, 'generic')
}
