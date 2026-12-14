import type { ApiError } from '@/shared/lib/http/api-error'

export type ErrorContext =
  | 'credentials'
  | 'password-confirmation'
  | 'login-code'
  | 'mfa'
  | 'oauth'
  | 'generic'

const CODE_KEYS: Readonly<Record<string, string>> = {
  invalid_refresh_token: 'errors.session_ended',
  unauthorized: 'errors.session_ended',
  invalid_verification_token: 'errors.invalid_verification_token',
  invalid_reset_token: 'errors.invalid_reset_token',
  invalid_reactivation_token: 'errors.invalid_reactivation_token',
  email_already_taken: 'errors.email_already_taken',
  username_already_taken: 'errors.username_already_taken',
  username_retired: 'errors.username_retired',
  conflict: 'errors.conflict',
  invalid_email: 'errors.invalid_email',
  invalid_username: 'errors.invalid_username',
  weak_password: 'errors.weak_password',
  validation_error: 'errors.validation_error',
  service_unavailable: 'errors.service_unavailable',
  payload_too_large: 'errors.payload_too_large',
  session_not_found: 'errors.session_not_found',
  user_not_found: 'errors.not_found',
  not_found: 'errors.not_found',
  forbidden: 'errors.forbidden',
  network: 'errors.network',
  timeout: 'errors.timeout',
  refresh_abandoned: 'errors.session_ended',
  method_not_allowed: 'errors.unknown',
  internal_error: 'errors.unknown',
  bad_request: 'errors.unknown',
  malformed_response: 'errors.unknown',
  username_reserved: 'errors.username_reserved',
  playbook_not_found: 'errors.not_found',
  version_not_found: 'errors.not_found',
  version_revoked: 'playbooks.errors.versionRevoked',
  invalid_os_target: 'playbooks.errors.invalidOsTarget',
  invalid_playbook_title: 'playbooks.errors.invalidPlaybookTitle',
  confirmation_mismatch: 'playbooks.errors.confirmationMismatch',
  step_payload_too_large: 'playbooks.errors.stepPayloadTooLarge',
  invalid_mfa_code: 'errors.invalid_mfa_code',
  mfa_challenge_expired: 'errors.mfa_challenge_expired',
  mfa_unavailable: 'errors.mfa_unavailable',
  mfa_enabled: 'errors.mfa_enabled',
  mfa_not_enabled: 'errors.mfa_not_enabled',
  mfa_not_set_up: 'errors.mfa_not_set_up',
  oauth_state_invalid: 'errors.oauth_state_invalid',
  oauth_code_invalid: 'errors.oauth_code_invalid',
  oauth_email_unverified: 'errors.oauth_email_unverified',
  oauth_account_exists: 'errors.oauth_account_exists',
  oauth_account_deactivated: 'errors.oauth_account_deactivated',
  oauth_identity_taken: 'errors.oauth_identity_taken',
  oauth_provider_linked: 'errors.oauth_provider_linked',
  oauth_unavailable: 'errors.oauth_unavailable',
  oauth_provider_not_found: 'errors.oauth_provider_not_found',
  identity_not_found: 'errors.not_found',
  username_already_claimed: 'errors.username_already_claimed',
  listing_requires_public: 'errors.listing_requires_public',
  catalog_entry_not_found: 'errors.catalog_entry_not_found',
  reauthentication_required: 'errors.reauthentication_required',
  email_unverified: 'errors.email_unverified',
  ai_key_required: 'errors.ai_key_required',
  ai_person_limit_reached: 'errors.ai_person_limit_reached',
  alert_rule_not_found: 'errors.not_found',
  invalid_alert_rule: 'alerts.errors.invalid',
  alert_rule_limit: 'alerts.errors.limit',
  feature_off: 'alerts.errors.off',
}

export function errorCopyKey(error: ApiError, context: ErrorContext): string {
  if (error.code === 'invalid_credentials') {
    if (context === 'password-confirmation') return 'errors.wrong_password'
    if (context === 'login-code') return 'errors.invalid_login_code'
    return 'errors.invalid_credentials'
  }
  if (error.code === 'too_many_requests') {
    return error.retryAfterSeconds !== null
      ? 'errors.too_many_requests_in'
      : 'errors.too_many_requests'
  }
  return CODE_KEYS[error.code] ?? 'errors.unknown'
}

export function formatRetryDuration(seconds: number, locale: string): string {
  const useMinutes = seconds >= 60
  const value = useMinutes ? Math.ceil(seconds / 60) : Math.max(seconds, 1)
  return new Intl.NumberFormat(locale, {
    style: 'unit',
    unit: useMinutes ? 'minute' : 'second',
    unitDisplay: 'long',
  }).format(value)
}

export function errorFlashValues(
  error: ApiError,
  locale: string,
): { duration: string } | undefined {
  if (error.code === 'too_many_requests' && error.retryAfterSeconds !== null) {
    return { duration: formatRetryDuration(error.retryAfterSeconds, locale) }
  }
  return undefined
}
