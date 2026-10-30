import { describe, expect, it } from 'vitest'
import { ApiError } from '@/shared/lib/http/api-error'
import { readGateFinding } from './gate-findings'
import { toPlaybookErrorView } from './playbook-error'

describe('gate findings', () => {
  it.each([
    ['steps.2.script', { stepIndex: 2, field: 'script', argvIndex: null }],
    ['steps.0.argv.0', { stepIndex: 0, field: 'argv', argvIndex: 0 }],
    ['steps.1.context.env.DB_URL', { stepIndex: 1, field: 'context.env.DB_URL', argvIndex: null }],
    ['steps.3', { stepIndex: 3, field: null, argvIndex: null }],
    ['steps', { stepIndex: null, field: null, argvIndex: null }],
  ])('reads %s as the step and field it names', (field, expected) => {
    expect(readGateFinding({ field, code: 'x', message: 'm' })).toMatchObject(expected)
  })

  it('puts a policy refusal on the banned step too, not in a generic banner', () => {
    const refused = new ApiError({
      status: 422,
      code: 'policy_violation',
      message: '',
      fields: [{ field: 'steps.0.name', code: 'policy_denied', message: 'telnetd is banned' }],
    })

    expect(toPlaybookErrorView(refused, 'publish')).toEqual({
      kind: 'steps',
      issues: [
        {
          path: { stepIndex: 0, module: null, field: 'name', argvIndex: null },
          messageKey: null,
          message: 'telnetd is banned',
        },
      ],
    })
  })

  it('puts a refused publish on the step it concerns instead of a generic message', () => {
    const refused = new ApiError({
      status: 422,
      code: 'gate_failed',
      message: '',
      fields: [{ field: 'steps.1.argv.0', code: 'command_not_allowed', message: "'rm' is not…" }],
    })

    expect(toPlaybookErrorView(refused, 'publish')).toEqual({
      kind: 'steps',
      issues: [
        {
          path: { stepIndex: 1, module: null, field: 'argv', argvIndex: 0 },
          messageKey: null,
          message: "'rm' is not…",
        },
      ],
    })
  })
})
