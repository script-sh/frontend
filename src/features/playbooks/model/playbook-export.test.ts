import { describe, expect, it } from 'vitest'
import { playbookResponse, stepResponse } from './draft-fixtures'
import { exportPlaybook, importPlaybook } from './playbook-export'
import { toNewPlaybookRequest } from './step-serialise'

const SOURCE = (() => {
  const playbook = playbookResponse(3, [
    stepResponse(0, { module: 'package', name: 'nginx', state: 'present' }),
    {
      ...stepResponse(1, { module: 'raw_shell', script: 'echo "$HOME"\n' }),
      context: { cwd: '/srv' },
    },
  ])
  return { ...playbook, current_version: { ...playbook.current_version, os_target: 'debian' } }
})()

describe('playbook export and import', () => {
  it('publishes exactly the steps it exported, contexts included', () => {
    const imported = importPlaybook(JSON.stringify(exportPlaybook(SOURCE)))
    if (!imported.ok) throw new Error(imported.reason)

    const request = toNewPlaybookRequest({
      title: imported.state.title,
      osTarget: imported.state.osTarget ?? 'ubuntu',
      steps: imported.state.steps,
    })

    expect(request).toEqual({
      title: 'Nginx on a fresh box',
      os_target: 'debian',
      steps: [
        { payload: { module: 'package', name: 'nginx', state: 'present' } },
        { payload: { module: 'raw_shell', script: 'echo "$HOME"\n' }, context: { cwd: '/srv' } },
      ],
    })
  })

  it.each([
    ['not JSON', 'nope{', 'notJson'],
    [
      'another format',
      JSON.stringify({ format: 'ansible', version: 1, title: 't', os_target: 'ubuntu', steps: [] }),
      'notAPlaybook',
    ],
    [
      'an unknown module',
      JSON.stringify({
        format: 'script.sh/playbook',
        version: 1,
        title: 't',
        os_target: 'ubuntu',
        steps: [{ payload: { module: 'rm_rf' } }],
      }),
      'notAPlaybook',
    ],
  ])('refuses %s instead of loading half of it', (_case, text, reason) => {
    expect(importPlaybook(text)).toEqual({ ok: false, reason })
  })
})
