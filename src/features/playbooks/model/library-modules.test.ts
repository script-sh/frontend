import { beforeEach, describe, expect, it } from 'vitest'
import type { StepPayloadJson } from '../api/types'
import { readDraft, writeDraft } from './draft-storage'
import { validateEditorState } from './schemas'
import { emptyPayload, type StepDraft, type StepPayloadDraft, sameStepPayload } from './step-draft'
import { fromPayloadJson, toPayloadJson } from './step-serialise'

const STORED: StepPayloadJson[] = [
  {
    module: 'file',
    path: '/etc/app.conf',
    content: 'port=$PORT\n"q"\n',
    state: 'present',
    mode: '0600',
    owner: 'app',
  },
  {
    module: 'line_in_file',
    path: '/etc/ssh/sshd_config',
    line: 'PermitRootLogin no',
    state: 'present',
  },
  { module: 'service', name: 'nginx', state: 'started', enabled: false },
  { module: 'service', name: 'cron', enabled: true },
  {
    module: 'user',
    name: 'deploy',
    state: 'present',
    system: false,
    shell: '/bin/bash',
    groups: ['docker', 'sudo'],
  },
  {
    module: 'download',
    url: 'https://example.com/a.tgz',
    path: '/opt/a.tgz',
    sha256: 'a'.repeat(64),
    mode: '0644',
  },
  { module: 'sysctl', key: 'net.ipv4.ip_forward', value: '1' },
  { module: 'group', name: 'deploy', state: 'present', system: true },
  {
    module: 'assert',
    arch: ['aarch64', 'x86_64'],
    commands: ['curl'],
    min_free_mb: 1024,
    path: '/var',
    min_memory_mb: 512,
  },
  { module: 'assert', path: '/', min_memory_mb: 256 },
  {
    module: 'cron',
    name: 'backup',
    schedule: '0 3 * * *',
    command: 'tar czf /b/$(date +%F).tgz /srv',
    user: 'root',
    state: 'present',
  },
  {
    module: 'template',
    path: '/etc/app/.env',
    content: `DB=\${DB_PASSWORD}\nhost=$host\n`,
    mode: '0600',
    owner: 'app',
  },
]

function step(payload: StepPayloadDraft): StepDraft {
  return { key: 'k', payload, context: null, hashId: null }
}

describe('library modules', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it.each(STORED.map((payload) => [payload.module, payload] as const))(
    '%s comes back from the editor exactly as the server stored it',
    (_module, payload) => {
      expect(toPayloadJson(fromPayloadJson(payload))).toEqual(payload)
    },
  )

  it('keeps "leave as is" distinct from "disabled" for a service', () => {
    const untouched = fromPayloadJson({ module: 'service', name: 'nginx', state: 'started' })

    expect(toPayloadJson(untouched)).not.toHaveProperty('enabled')
    expect(
      toPayloadJson(fromPayloadJson({ module: 'service', name: 'nginx', enabled: false })),
    ).toEqual({ module: 'service', name: 'nginx', enabled: false })
  })

  it('refuses a service that is asked to do nothing before the server has to', () => {
    const issues = validateEditorState(
      {
        title: 't',
        targets: ['ubuntu'],
        steps: [step({ module: 'service', name: 'nginx', state: '', enabled: '' })],
      },
      'edit',
    )

    expect(issues.map((issue) => issue.messageKey)).toEqual([
      'playbooks.validation.serviceNeedsAction',
    ])
  })

  it('refuses an unpinned or plain-http download in the editor', () => {
    const issues = validateEditorState(
      {
        title: 't',
        targets: ['ubuntu'],
        steps: [
          step({
            module: 'download',
            url: 'http://example.com/a',
            path: '/a',
            sha256: 'abc',
            mode: '0644',
            owner: '',
          }),
        ],
      },
      'edit',
    )

    expect(issues.map((issue) => issue.messageKey).sort()).toEqual([
      'playbooks.validation.httpsRequired',
      'playbooks.validation.sha256Invalid',
    ])
  })

  it('splits typed groups on commas and spaces, as the server stores them', () => {
    const typed = { ...emptyPayload('user'), name: 'deploy', groups: 'sudo,  docker wheel' }

    expect(toPayloadJson(typed)).toMatchObject({ groups: ['sudo', 'docker', 'wheel'] })
  })

  it('keeps a half-written library step in a stored draft instead of dropping the draft', () => {
    const half = { ...emptyPayload('file'), path: '/etc/motd' }
    writeDraft(
      {
        schema: 1,
        playbookId: 'pb',
        baseVersionNumber: 1,
        savedAt: Date.now(),
        title: null,
        targets: ['ubuntu'],
        steps: [{ payload: half, context: null, hashId: null }],
      },
      'active',
    )

    const read = readDraft('pb', 'active')

    expect(read).not.toBeNull()
    expect(read?.steps[0]?.payload).toEqual(half)
  })

  it('treats two drafts of the same library step as unchanged whatever their key order', () => {
    const left: StepPayloadDraft = { module: 'sysctl', key: 'a.b', value: '1' }
    const right = { value: '1', key: 'a.b', module: 'sysctl' } as StepPayloadDraft

    expect(sameStepPayload(left, right)).toBe(true)
    expect(sameStepPayload(left, { ...left, value: '2' })).toBe(false)
  })

  it('refuses preconditions that check nothing, and a disk size that is not a whole number', () => {
    const issues = validateEditorState(
      {
        title: 't',
        targets: ['ubuntu'],
        steps: [
          step({
            module: 'assert',
            arch: '',
            commands: '',
            minFreeMb: '',
            path: '/',
            minMemoryMb: '',
          }),
          step({
            module: 'assert',
            arch: '',
            commands: '',
            minFreeMb: '1.5',
            path: '/',
            minMemoryMb: '',
          }),
        ],
      },
      'edit',
    )

    expect(issues.map((issue) => issue.messageKey).sort()).toEqual([
      'playbooks.validation.assertNeedsCheck',
      'playbooks.validation.positiveNumber',
    ])
  })
})
