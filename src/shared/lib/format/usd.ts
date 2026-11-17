export function usd(amount: string | null): string {
  if (amount === null) return '-'
  const value = Number(amount)
  if (value === 0) return '$0.00'
  return value < 0.01 ? `$${value.toFixed(6).replace(/0+$/, '')}` : `$${value.toFixed(2)}`
}
