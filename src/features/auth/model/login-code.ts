export const LOGIN_CODE_LENGTH = 6
export const RESEND_COOLDOWN_SECONDS = 60

export function normalizeLoginCode(raw: string): string {
  return raw.replace(/[^0-9]/g, '').slice(0, LOGIN_CODE_LENGTH)
}

export function isCompleteLoginCode(code: string): boolean {
  return code.length === LOGIN_CODE_LENGTH && /^[0-9]+$/.test(code)
}
