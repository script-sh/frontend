import type { OsTargetValue } from '../api/types'
import { COMPOSE_TEMPLATES } from './compose-templates'
import {
  type EditorState,
  type StepDraft,
  type StepPayloadDraft,
  withFreshKeys,
} from './step-draft'

export type TemplateId =
  | 'nginx'
  | 'docker'
  | 'postgres'
  | 'toolbox'
  | 'firewall'
  | 'alpineNginx'
  | (typeof COMPOSE_TEMPLATES)[number]['id']

export type PlaybookTemplate = {
  id: TemplateId
  targets: OsTargetValue[]
  payloads: StepPayloadDraft[]
}

const packageStep = (name: string): StepPayloadDraft => ({
  module: 'package',
  name,
  state: 'present',
  version: '',
})

const serviceStep = (name: string): StepPayloadDraft => ({
  module: 'service',
  name,
  state: 'started',
  enabled: 'enabled',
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
    payloads: [packageStep('nginx'), directoryStep('/var/www/app', '0755'), serviceStep('nginx')],
  },
  {
    id: 'docker',
    targets: ['ubuntu'],
    payloads: [packageStep('docker.io'), packageStep('docker-compose-v2'), serviceStep('docker')],
  },
  {
    id: 'postgres',
    targets: ['debian'],
    payloads: [packageStep('postgresql'), serviceStep('postgresql')],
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
  ...COMPOSE_TEMPLATES,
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
