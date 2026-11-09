import type { BudgetChange } from '../api/budget'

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

export function usd(amount: string | null): string {
  if (amount === null) return '-'
  const value = Number(amount)
  if (value === 0) return '$0.00'
  return value < 0.01 ? `$${value.toFixed(6).replace(/0+$/, '')}` : `$${value.toFixed(2)}`
}

export function pricePair(input: string, output: string) {
  const first = input.trim()
  const second = output.trim()
  if (first === '' && second === '') return {}
  const valid = (raw: string) => raw !== '' && Number.isFinite(Number(raw)) && Number(raw) >= 0
  if (!valid(first) || !valid(second)) return null
  return { input_usd_per_mtok: first, output_usd_per_mtok: second }
}
