import type { PlaybookResponse, StepPayloadJson, StepResponse } from '../api/types'

export function stepResponse(index: number, payload: StepPayloadJson): StepResponse {
  return { index, hash_id: `hash-${index}`, payload, context: {} }
}

export function playbookResponse(
  versionNumber: number,
  steps: StepResponse[] = [stepResponse(0, { module: 'package', name: 'nginx', state: 'present' })],
): PlaybookResponse {
  return {
    id: 'pb-1',
    workspace_id: 'ws-personal',
    title: 'Nginx on a fresh box',
    default_targets: ['ubuntu'],
    default_context: {},
    visibility: 'public',
    latest_link_enabled: false,
    tags: [],
    pulls: { count: 0, last_pulled_at: null },
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
    current_version: {
      id: `v-${versionNumber}`,
      playbook_id: 'pb-1',
      version_number: versionNumber,
      targets: ['ubuntu'],
      context: {},
      revoked_at: null,
      restored_from_version_id: null,
      created_at: '2026-01-01T00:00:00Z',
      pullable: true,
      pulls: { count: 0, last_pulled_at: null },
      required_variables: [],
      steps,
    },
  }
}

export function envelopeJson(args: {
  baseVersionNumber: number | null
  savedAt?: number
  name: string
}): string {
  return JSON.stringify({
    schema: 1,
    playbookId: 'pb-1',
    baseVersionNumber: args.baseVersionNumber,
    savedAt: args.savedAt ?? Date.now(),
    title: null,
    osTarget: 'ubuntu',
    steps: [
      {
        payload: { module: 'package', name: args.name, state: 'present' },
        context: null,
        hashId: null,
      },
    ],
  })
}

export function firstPackageName(steps: readonly { payload: unknown }[]): string | null {
  const payload = steps[0]?.payload
  if (payload === null || typeof payload !== 'object') return null
  const named = payload as { module?: unknown; name?: unknown }
  return named.module === 'package' && typeof named.name === 'string' ? named.name : null
}
