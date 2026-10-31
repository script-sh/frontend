import type { OsTargetValue } from '../api/types'
import {
  type EditorState,
  newArgvDraft,
  type StepDraft,
  type StepPayloadDraft,
  withFreshKeys,
} from './step-draft'

export type TemplateId = 'nginx' | 'docker' | 'postgres' | 'toolbox' | 'firewall' | 'alpineNginx'

export type PlaybookTemplate = {
  id: TemplateId
  targets: OsTargetValue[]
  payloads: StepPayloadDraft[]
}

const packageStep = (name: string): StepPayloadDraft => ({
  module: 'package',
  name,
  state: 'present',
})

const commandStep = (...argv: string[]): StepPayloadDraft => ({
  module: 'command',
  argv: argv.map((value) => newArgvDraft(value)),
})

const shellStep = (...lines: string[]): StepPayloadDraft => ({
  module: 'raw_shell',
  script: lines.join('\n'),
})

const directoryStep = (path: string, mode: string): StepPayloadDraft => ({
  module: 'directory',
  path,
  state: 'present',
  mode,
  owner: '',
})

export const PLAYBOOK_TEMPLATES: readonly PlaybookTemplate[] = [
  {
    id: 'nginx',
    targets: ['ubuntu'],
    payloads: [
      packageStep('nginx'),
      directoryStep('/var/www/app', '0755'),
      commandStep('systemctl', 'enable', '--now', 'nginx'),
    ],
  },
  {
    id: 'docker',
    targets: ['ubuntu'],
    payloads: [
      packageStep('docker.io'),
      packageStep('docker-compose-v2'),
      commandStep('systemctl', 'enable', '--now', 'docker'),
    ],
  },
  {
    id: 'postgres',
    targets: ['debian'],
    payloads: [
      packageStep('postgresql'),
      commandStep('systemctl', 'enable', '--now', 'postgresql'),
    ],
  },
  {
    id: 'toolbox',
    targets: ['ubuntu'],
    payloads: ['curl', 'git', 'htop', 'unzip', 'ca-certificates'].map(packageStep),
  },
  {
    id: 'firewall',
    targets: ['ubuntu'],
    payloads: [packageStep('ufw'), shellStep('ufw allow OpenSSH', 'ufw --force enable')],
  },
  {
    id: 'alpineNginx',
    targets: ['alpine'],
    payloads: [
      packageStep('nginx'),
      directoryStep('/var/www/app', '0755'),
      shellStep('rc-update add nginx default'),
    ],
  },
]

export function templateEditorState(template: PlaybookTemplate, title: string): EditorState {
  return {
    title,
    targets: template.targets,
    steps: template.payloads.map(
      (payload): StepDraft => ({
        key: crypto.randomUUID(),
        payload: withFreshKeys(payload),
        context: null,
        hashId: null,
      }),
    ),
  }
}

export function isEmptyDraft(state: EditorState): boolean {
  return state.title.trim() === '' && state.steps.length === 0
}
