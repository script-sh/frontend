import { describe, expect, it } from 'vitest'
import { budgetChange, personLimitChange, personLimitForm, pricePair, usd } from './money'

describe('budgetChange', () => {
  it('reads a blank cap as no cap, and both blank as removing the budget', () => {
    expect(budgetChange('20', '')).toEqual({ monthly_usd: '20', daily_usd: null })
    expect(budgetChange('', '')).toEqual({ monthly_usd: null, daily_usd: null })
  })

  it('refuses what the server would refuse: zero, a third decimal, a negative', () => {
    expect(budgetChange('0', '')).toBeNull()
    expect(budgetChange('1.005', '')).toBeNull()
    expect(budgetChange('-5', '')).toBeNull()
    expect(budgetChange('', '1000001')).toBeNull()
  })
})

describe('usd', () => {
  it('does not round a real small cost down to nothing', () => {
    expect(usd('0.000123')).toBe('$0.000123')
    expect(usd('0')).toBe('$0.00')
    expect(usd('12.5')).toBe('$12.50')
    expect(usd(null)).toBe('-')
  })
})

describe('pricePair', () => {
  it('takes both prices or neither, because one alone cannot give a cost', () => {
    expect(pricePair('', '')).toEqual({})
    expect(pricePair('3', '')).toBeNull()
    expect(pricePair('', '15')).toBeNull()
    expect(pricePair('0', '15')).toEqual({ input_usd_per_mtok: '0', output_usd_per_mtok: '15' })
    expect(pricePair('-1', '15')).toBeNull()
  })
})

describe('the per-person cap', () => {
  it('reads 0 as off and sends 0 to turn it off, whatever amount is still typed', () => {
    expect(personLimitForm({ daily_usd: '0.00' })).toEqual({ on: false, amount: '' })
    expect(personLimitForm({ daily_usd: '5.00' })).toEqual({ on: true, amount: '5.00' })
    expect(personLimitChange({ on: false, amount: '12' })).toEqual({ daily_usd: '0' })
    expect(personLimitChange(personLimitForm({ daily_usd: '0' }))).toEqual({ daily_usd: '0' })
  })

  it('never sends 0 or an empty amount as a cap that is switched on', () => {
    expect(personLimitChange({ on: true, amount: '' })).toBeNull()
    expect(personLimitChange({ on: true, amount: '0' })).toBeNull()
    expect(personLimitChange({ on: true, amount: '2.50' })).toEqual({ daily_usd: '2.50' })
  })
})
