import { describe, expect, it } from 'vitest'
import { checkKindOf, distinctFindings, groupByStep } from './check-groups'
import type { GateFinding } from './gate-findings'

function finding(stepIndex: number | null, code: string): GateFinding {
  return { stepIndex, field: null, argvIndex: null, code, message: code }
}

describe('check groups', () => {
  it('sorts gate codes into the four checks, prefixes before the fallback', () => {
    expect(checkKindOf('compiled_script_invalid')).toBe('script')
    expect(checkKindOf('script_check_failed')).toBe('shell')
    expect(checkKindOf('package_name_differs')).toBe('systems')
    expect(checkKindOf('command_not_allowed')).toBe('fields')
  })

  it('puts step 0 first and the whole-script findings last', () => {
    const groups = groupByStep([
      finding(null, 'a'),
      finding(2, 'b'),
      finding(0, 'c'),
      finding(2, 'd'),
    ])
    expect(groups.map((group) => [group.stepIndex, group.findings.length])).toEqual([
      [0, 1],
      [2, 2],
      [null, 1],
    ])
  })

  it('drops an assembly finding that repeats a step finding, and keeps one that does not', () => {
    const step = { ...finding(3, 'script_check_failed'), message: 'SC2086: quote it' }
    const echo = { ...finding(null, 'compiled_script_invalid'), message: 'SC2086: quote it' }
    const own = { ...finding(null, 'compiled_script_invalid'), message: 'SC1009: parse' }
    expect(distinctFindings([step, echo, own])).toEqual([step, own])
  })
})
