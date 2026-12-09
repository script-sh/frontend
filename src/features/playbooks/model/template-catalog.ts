import type { StepResponse } from '../api/types'
import { toPayloadJson } from './step-serialise'
import { PLAYBOOK_TEMPLATES, type PlaybookTemplate, type TemplateId } from './templates'

export const TEMPLATE_CATEGORIES = [
  'web',
  'data',
  'containers',
  'monitoring',
  'security',
  'tools',
] as const

export type TemplateCategory = (typeof TEMPLATE_CATEGORIES)[number]

export const TEMPLATE_CATEGORY: Readonly<Record<TemplateId, TemplateCategory>> = {
  nginx: 'web',
  alpineNginx: 'web',
  caddyCompose: 'web',
  wordpressCompose: 'web',
  nextcloudCompose: 'web',
  postgres: 'data',
  postgresCompose: 'data',
  mysqlCompose: 'data',
  mongodbCompose: 'data',
  redisCompose: 'data',
  memcachedCompose: 'data',
  rabbitmqCompose: 'data',
  docker: 'containers',
  registryCompose: 'containers',
  monitoringCompose: 'monitoring',
  uptimeKumaCompose: 'monitoring',
  firewall: 'security',
  toolbox: 'tools',
  giteaCompose: 'tools',
  jenkinsCompose: 'tools',
}

export const FEATURED_TEMPLATES: readonly TemplateId[] = [
  'nginx',
  'docker',
  'postgresCompose',
  'monitoringCompose',
  'firewall',
  'wordpressCompose',
]

const REQUIRED_VARIABLE = /\$\{([A-Za-z_][A-Za-z0-9_]*):\?/g

export function requiredVariables(template: PlaybookTemplate): string[] {
  const found = new Set<string>()
  for (const payload of template.payloads) {
    if (payload.module !== 'raw_shell') continue
    for (const match of payload.script.matchAll(REQUIRED_VARIABLE)) {
      const [, name] = match
      if (name !== undefined) found.add(name)
    }
  }
  return [...found]
}

export function templateSteps(template: PlaybookTemplate): StepResponse[] {
  return template.payloads.map((payload, index) => ({
    index,
    hash_id: `${template.id}:${index}`,
    payload: toPayloadJson(payload),
    context: {},
  }))
}

export function templatesIn(category: TemplateCategory | null): PlaybookTemplate[] {
  if (category === null) {
    return FEATURED_TEMPLATES.flatMap(
      (id) => PLAYBOOK_TEMPLATES.find((template) => template.id === id) ?? [],
    )
  }
  return PLAYBOOK_TEMPLATES.filter((template) => TEMPLATE_CATEGORY[template.id] === category)
}
