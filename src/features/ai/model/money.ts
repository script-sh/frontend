import { usd } from '@/shared/lib/format/usd'
import type { BudgetChange, PersonLimit } from '../api/budget'

export { usd }

const MIN_CAP = 0.01
const MAX_CAP = 1_000_000
const AMOUNT = /^\d+(\.\d{1,2})?$/

function cap(raw: string): { valid: boolean; value: string | null } {
  const trimmed = raw.trim()
  if (trimmed === '') return { valid: true, value: null }
  const amount = Number(trimmed)
  return {
    valid: AMOUNT.test(trimmed) && amount >= MIN_CAP && amount <= MAX_CAP,
    value: trimmed,
  }
}

export function budgetChange(monthly: string, daily: string): BudgetChange | null {
  const month = cap(monthly)
  const day = cap(daily)
  if (!month.valid || !day.valid) return null
  return { monthly_usd: month.value, daily_usd: day.value }
}

export function pricePair(input: string, output: string) {
  const first = input.trim()
  const second = output.trim()
  if (first === '' && second === '') return {}
  const valid = (raw: string) => raw !== '' && Number.isFinite(Number(raw)) && Number(raw) >= 0
  if (!valid(first) || !valid(second)) return null
  return { input_usd_per_mtok: first, output_usd_per_mtok: second }
}

const MAX_PRICE = 999_999.9999
const PER_MINUTE = /^\d+(\.\d{1,4})?$/

export function priceOfMinute(raw: string): { valid: boolean; value: string | null } {
  const trimmed = raw.trim()
  if (trimmed === '') return { valid: true, value: null }
  return {
    valid: PER_MINUTE.test(trimmed) && Number(trimmed) <= MAX_PRICE,
    value: trimmed,
  }
}

export function audioMinutes(seconds: number): string {
  return String(Math.ceil(seconds / 6) / 10)
}

export type PersonLimitForm = { on: boolean; amount: string }

export const PERSON_LIMIT_OFF = '0'

export function personLimitForm(limit: PersonLimit): PersonLimitForm {
  return Number(limit.daily_usd) === 0
    ? { on: false, amount: '' }
    : { on: true, amount: limit.daily_usd }
}

export function personLimitChange(form: PersonLimitForm): PersonLimit | null {
  if (!form.on) return { daily_usd: PERSON_LIMIT_OFF }
  const amount = cap(form.amount)
  return amount.valid && amount.value !== null ? { daily_usd: amount.value } : null
}
