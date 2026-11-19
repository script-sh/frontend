import { describe, expect, it } from 'vitest'
import { allowanceLeft } from './allowance'

describe('allowanceLeft', () => {
  it('floors to whole cents and never overstates what is left', () => {
    expect(allowanceLeft({ limit_usd: 0.5, spent_usd: 0.37 })).toBe('$0.13')
    expect(allowanceLeft({ limit_usd: 0.5, spent_usd: 0.371 })).toBe('$0.12')
  })

  it('is never negative and shows a sub-cent remainder exactly', () => {
    expect(allowanceLeft({ limit_usd: 0.5, spent_usd: 0.51 })).toBe('$0.00')
    expect(allowanceLeft({ limit_usd: 0.5, spent_usd: 0.499995 })).toBe('$0.000005')
  })
})
