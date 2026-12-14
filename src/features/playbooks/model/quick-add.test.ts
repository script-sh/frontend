import { describe, expect, it } from 'vitest'
import { parseQuickAdd } from './quick-add'

function summarise(line: string): unknown {
  const result = parseQuickAdd(line)
  return result.kind === 'step' ? { kind: 'step', payload: result.step.payload } : result
}

describe('parseQuickAdd', () => {
  it.each([
    [
      'package nginx',
      {
        kind: 'step',
        payload: { module: 'package', name: 'nginx', state: 'present', version: '' },
      },
    ],
    [
      '  directory /etc/app  ',
      {
        kind: 'step',
        payload: { module: 'directory', path: '/etc/app', state: 'present', mode: '', owner: '' },
      },
    ],
    [
      'directory /srv/my  app',
      {
        kind: 'step',
        payload: {
          module: 'directory',
          path: '/srv/my  app',
          state: 'present',
          mode: '',
          owner: '',
        },
      },
    ],
    ['', { kind: 'empty' }],
    ['   \t ', { kind: 'empty' }],
    ['package', { kind: 'missing-value', keyword: 'package' }],
    ['directory\t', { kind: 'missing-value', keyword: 'directory' }],
    ['command ls', { kind: 'wrong-surface', keyword: 'command' }],
    ['raw_shell set -e', { kind: 'wrong-surface', keyword: 'raw_shell' }],
    ['apt install nginx', { kind: 'unknown-keyword' }],
    ['Package nginx', { kind: 'unknown-keyword' }],
  ])('%j', (line, expected) => {
    expect(summarise(line)).toEqual(expected)
  })
})
