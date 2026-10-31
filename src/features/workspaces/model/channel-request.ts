import type { ChannelKind, NotificationEvent } from '../api/notifications'

export type ChannelRequest = { kind: ChannelKind; target: string; events: NotificationEvent[] }

export function channelRequest(
  kind: ChannelKind,
  target: string,
  events: ReadonlySet<NotificationEvent>,
): ChannelRequest | null {
  const trimmed = target.trim()
  if (trimmed === '' || events.size === 0) return null
  if (kind === 'webhook' && !trimmed.startsWith('https://')) return null
  return { kind, target: trimmed, events: [...events].sort() }
}
