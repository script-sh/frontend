import { describe, expect, it } from 'vitest'
import { loginSchema, signupSchema } from './schemas'

const SHORT_BUT_HEAVY = 'пароль1'
const TWENTY_EMOJI = '🙂'.repeat(20)

function bytes(value: string): number {
  return new TextEncoder().encode(value).length
}

function passwordIssue(password: string): string | undefined {
  const result = signupSchema.safeParse({
    email: 'someone@example.com',
    password,
    username: 'marat',
  })
  if (result.success) return undefined
  return result.error.issues.find((issue) => issue.path[0] === 'password')?.message
}

function username(raw: string) {
  return signupSchema.safeParse({
    email: 'someone@example.com',
    password: 'a-long-enough-password',
    username: raw,
  })
}

describe('the username rule', () => {
  it('lowercases what the user typed instead of refusing it, as the server casefolds', () => {
    const parsed = username('  Marat  ')

    expect(parsed.success).toBe(true)
    expect(parsed.success && parsed.data.username).toBe('marat')
  })

  it('refuses a handle that would shadow one of our own routes', () => {
    const parsed = username('Settings')

    expect(parsed.success).toBe(false)
    expect(
      parsed.success
        ? undefined
        : parsed.error.issues.find((issue) => issue.path[0] === 'username')?.message,
    ).toBe('validation.username_reserved')
  })
})

describe('the password rule', () => {
  it('measures the lower bound in characters, where the server measures characters', () => {
    expect(SHORT_BUT_HEAVY).toHaveLength(7)
    expect(bytes(SHORT_BUT_HEAVY)).toBe(13)

    expect(passwordIssue(SHORT_BUT_HEAVY)).toBe('validation.password_too_short')
  })

  it('measures the upper bound in bytes, where bcrypt measures bytes', () => {
    expect(TWENTY_EMOJI.length).toBeLessThan(72)
    expect(bytes(TWENTY_EMOJI)).toBe(80)

    expect(passwordIssue(TWENTY_EMOJI)).toBe('validation.password_too_long_bytes')
  })

  it('is not imposed on sign-in, where a password older than the rule must still work', () => {
    const both = [SHORT_BUT_HEAVY, TWENTY_EMOJI]

    for (const password of both) {
      expect(loginSchema.safeParse({ email: 'someone@example.com', password }).success).toBe(true)
    }
  })
})
