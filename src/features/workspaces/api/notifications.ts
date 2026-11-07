import { apiPaths } from '@/shared/config/api-paths'
import { apiJson, apiVoid } from '@/shared/lib/http/client'

export const NOTIFICATION_EVENTS = [
  'run.failed',
  'run.drift',
  'version.awaiting_approval',
  'analysis.danger',
  'member.joined',
  'member.removed',
  'machine_token.created',
  'change_request.opened',
  'change_request.decided',
] as const

export type NotificationEvent = (typeof NOTIFICATION_EVENTS)[number]
export type ChannelKind = 'webhook' | 'email'

export type Channel = {
  id: number
  kind: ChannelKind
  target: string
  events: NotificationEvent[]
  created_by: string | null
  created_at: string
}

export type CreatedChannel = Channel & { secret: string | null }

export type Delivery = {
  id: number
  channel_id: number
  kind: ChannelKind
  target: string
  event: string
  status: 'pending' | 'delivered' | 'failed'
  attempts: number
  last_status: number | null
  last_error: string | null
  next_attempt_at: string | null
  delivered_at: string | null
  created_at: string
}

export function getChannels(workspaceId: string): Promise<{ items: Channel[] }> {
  return apiJson<{ items: Channel[] }>({
    path: apiPaths.workspaceChannels(workspaceId),
    auth: 'required',
  })
}

export function postChannel(
  workspaceId: string,
  body: { kind: ChannelKind; target: string; events: NotificationEvent[] },
): Promise<CreatedChannel> {
  return apiJson<CreatedChannel>({
    path: apiPaths.workspaceChannels(workspaceId),
    method: 'POST',
    body,
    auth: 'required',
  })
}

export function deleteChannel(workspaceId: string, channelId: number): Promise<void> {
  return apiVoid({
    path: apiPaths.workspaceChannel(workspaceId, channelId),
    method: 'DELETE',
    auth: 'required',
  })
}

export function postChannelTest(workspaceId: string, channelId: number): Promise<void> {
  return apiVoid({
    path: apiPaths.workspaceChannelTest(workspaceId, channelId),
    method: 'POST',
    auth: 'required',
  })
}

export function getDeliveries(workspaceId: string): Promise<{ items: Delivery[] }> {
  return apiJson<{ items: Delivery[] }>({
    path: apiPaths.workspaceDeliveries(workspaceId),
    auth: 'required',
  })
}
