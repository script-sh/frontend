import type { ChatContext } from '../api/assistant'
import { acceptableParam, type Destination, strictParams } from './destinations'

type Raw = Record<string, string | null | undefined>

const DEFAULT_WORKSPACE_TAB = 'members'

function built(destination: Destination, raw: Raw): ChatContext | null {
  const kept: Record<string, string> = {}
  for (const [name, value] of Object.entries(raw)) {
    if (typeof value === 'string' && acceptableParam(destination, name, value)) {
      kept[name] = value
    }
  }
  const checked = strictParams(destination, kept)
  return checked === null ? null : { destination, params: checked }
}

function playbookContext(segments: string[], search: URLSearchParams): ChatContext | null {
  const playbookId = segments[1]
  if (segments.length === 2 && playbookId === 'new') return built('new_playbook', {})
  if (segments.length === 2) {
    return built('playbook', {
      playbook_id: playbookId,
      tab: search.get('view') === 'script' ? 'script' : 'steps',
    })
  }
  const section = segments[2]
  if (segments.length === 3 && section === 'edit') {
    return built('playbook', { playbook_id: playbookId })
  }
  if (segments.length === 3 && section === 'compare') {
    const base = search.get('base')
    const head = search.get('head')
    return base !== null && head !== null
      ? built('compare', { playbook_id: playbookId, base_version_id: base, head_version_id: head })
      : built('playbook', { playbook_id: playbookId, tab: 'versions' })
  }
  if (segments.length === 3) return built('playbook', { playbook_id: playbookId, tab: section })
  if (segments.length === 4 && section === 'versions') {
    return built('version', { playbook_id: playbookId, version_id: segments[3] })
  }
  return null
}

export function contextOf(pathname: string, search: URLSearchParams): ChatContext | null {
  const segments = pathname.split('/').filter((segment) => segment.length > 0)
  const area = segments[0]
  switch (area) {
    case 'playbooks':
      return segments.length === 1
        ? built('playbooks', { q: search.get('q'), tag: search.get('tag') })
        : playbookContext(segments, search)
    case 'fleet':
      if (segments.length === 1) {
        return built('fleet', {
          q: search.get('q'),
          selector: search.get('selector'),
          status: search.get('status'),
          playbook_id: search.get('playbook'),
        })
      }
      return segments.length === 2
        ? built('machine', { machine_id: segments[1], tab: search.get('tab') })
        : null
    case 'requests':
      if (segments.length === 1) {
        return built('requests', { state: search.get('state') === 'all' ? 'all' : null })
      }
      return segments.length === 2 ? built('request', { change_request_id: segments[1] }) : null
    case 'workspaces':
      if (segments.length === 2) {
        return built('workspace_settings', { tab: search.get('tab') ?? DEFAULT_WORKSPACE_TAB })
      }
      return segments.length === 4 && segments[2] === 'operators'
        ? built('operator', { operator_id: segments[3] })
        : null
    case 'settings':
      return segments.length === 1 ? built('account_settings', {}) : null
    default:
      return null
  }
}
