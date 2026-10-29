import { z } from 'zod'
import { RESERVED_USERNAMES } from '@/shared/config/constants'
import { byteLength } from '@/shared/lib/format/bytes'

const LOOSE_EMAIL_PATTERN = /^[^@\s]+@[^@\s]+\.[^@\s]+$/
const USERNAME_PATTERN = /^[a-z0-9](?:[a-z0-9]|[_-](?![_-]))*[a-z0-9]$/
const ALL_DIGITS_PATTERN = /^\d+$/

const looseEmailSchema = z
  .string()
  .transform((value) => value.trim().toLowerCase())
  .superRefine((value, ctx) => {
    if (value.length === 0 || value.length > 70 || !LOOSE_EMAIL_PATTERN.test(value)) {
      ctx.addIssue({ code: 'custom', message: 'errors.invalid_email' })
    }
  })

const passwordSchema = z.string().superRefine((value, ctx) => {
  if (value.length < 8) {
    ctx.addIssue({ code: 'custom', message: 'validation.password_too_short' })
    return
  }
  if (byteLength(value) > 72) {
    ctx.addIssue({ code: 'custom', message: 'validation.password_too_long_bytes' })
  }
})

const usernameSchema = z
  .string()
  .transform((value) => value.trim().toLowerCase())
  .superRefine((value, ctx) => {
    if (value.length < 3 || value.length > 50) {
      ctx.addIssue({ code: 'custom', message: 'errors.invalid_username' })
      return
    }
    if (!USERNAME_PATTERN.test(value)) {
      ctx.addIssue({ code: 'custom', message: 'errors.invalid_username' })
      return
    }
    if (ALL_DIGITS_PATTERN.test(value)) {
      ctx.addIssue({ code: 'custom', message: 'errors.invalid_username' })
      return
    }
    if (RESERVED_USERNAMES.has(value)) {
      ctx.addIssue({ code: 'custom', message: 'validation.username_reserved' })
    }
  })

const requiredStringSchema = (maxLength: number) =>
  z.string().min(1, 'validation.required').max(maxLength, 'validation.tooLong')

export const tokenSchema = z
  .string()
  .min(1, 'validation.required')
  .max(512, 'validation.tooLong')
  .regex(/^[A-Za-z0-9_-]+$/, 'validation.required')

export const loginSchema = z.object({
  email: requiredStringSchema(320),
  password: requiredStringSchema(1024),
})

export const signupSchema = z.object({
  email: looseEmailSchema,
  password: passwordSchema,
  username: usernameSchema,
})

export const forgotPasswordSchema = z.object({
  email: looseEmailSchema,
})

export const loginCodeEmailSchema = z.object({
  email: looseEmailSchema,
})

export const resetPasswordSchema = z.object({
  newPassword: passwordSchema,
})

export type LoginSchema = z.infer<typeof loginSchema>
export type SignupSchema = z.infer<typeof signupSchema>
export type ForgotPasswordSchema = z.infer<typeof forgotPasswordSchema>
export type ResetPasswordSchema = z.infer<typeof resetPasswordSchema>
export type LoginCodeEmailSchema = z.infer<typeof loginCodeEmailSchema>

export function looseEmailForCheck(raw: string): string | null {
  const result = looseEmailSchema.safeParse(raw)
  return result.success ? result.data : null
}
