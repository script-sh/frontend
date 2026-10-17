import { describe, expect, it } from 'vitest'
import { parseStepFieldPath } from './step-field-path'

describe('parseStepFieldPath', () => {
  it.each([
    ['steps', null],
    ['title', null],
    ['steps.0', { stepIndex: 0, module: null, field: null, argvIndex: null }],
    ['steps.2.payload', { stepIndex: 2, module: null, field: null, argvIndex: null }],
    [
      'steps.0.payload.raw_shell.script',
      { stepIndex: 0, module: 'raw_shell', field: 'script', argvIndex: null },
    ],
    [
      'steps.4.payload.command.argv.2',
      { stepIndex: 4, module: 'command', field: 'argv', argvIndex: 2 },
    ],
    ['steps.1.context.cwd', { stepIndex: 1, module: null, field: 'context.cwd', argvIndex: null }],
    ['steps.x.payload.package.name', null],
    ['steps.0.payload.unknown.name', null],
  ])('%s', (field, expected) => {
    expect(parseStepFieldPath(field)).toEqual(expected)
  })
})
