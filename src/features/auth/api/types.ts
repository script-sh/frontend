export type AccessTokenResponse = {
  access_token: string
  token_type?: 'bearer'
  expires_in: number
}

export type MfaChallengeResponse = {
  mfa_required: true
  mfa_token: string
  expires_in: number
}

export type SignInResponse = AccessTokenResponse | MfaChallengeResponse

export function isMfaChallenge(response: SignInResponse): response is MfaChallengeResponse {
  return 'mfa_required' in response && response.mfa_required
}

export type EmailCheckResponse = { exists: boolean }
