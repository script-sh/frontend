import { apiPaths } from '@/shared/config/api-paths'
import { apiJson, apiStream, apiUpload, apiVoid } from '@/shared/lib/http/client'

export type ChatMode = 'ask' | 'playbook' | 'normal'

export type Effort = 'low' | 'medium' | 'high'

export const EFFORTS: readonly Effort[] = ['low', 'medium', 'high']

export type ModelRef = { platform: true } | { provider_id: string; id: string }

export type ChatChoice = {
  mode: ChatMode
  targets?: readonly string[]
  model?: ModelRef
  effort?: Effort
}

export const NORMAL_CHOICE: ChatChoice = { mode: 'normal' }

function choiceBody(choice: ChatChoice): {
  mode?: ChatMode
  targets?: readonly string[]
  model?: ModelRef
  effort?: Effort
} {
  return {
    ...(choice.mode === 'normal' ? {} : { mode: choice.mode }),
    ...(choice.mode === 'playbook' && choice.targets !== undefined
      ? { targets: choice.targets }
      : {}),
    ...(choice.model === undefined ? {} : { model: choice.model }),
    ...(choice.effort === undefined ? {} : { effort: choice.effort }),
  }
}

export type ChatModelChoice = {
  id: string
  source: 'platform' | 'workspace'
  provider_id: string | null
  provider_name: string | null
  provider_kind: string | null
  model: string | null
  name: string | null
  label: string | null
  is_default: boolean
  efforts: Effort[]
  context_window: number | null
  input_usd_per_mtok: string | null
  output_usd_per_mtok: string | null
  price_known: boolean
  usable: boolean
  unavailable_reason: 'missing' | 'no_tools' | 'provider' | 'price' | null
}

export type AssistantState = {
  modes?: ChatMode[]
  enabled: boolean
  operator_id: string | null
  usable: boolean
  source: 'workspace' | 'platform' | 'none'
  model: string | null
  allowance: { limit_usd: number; spent_usd: number } | null
  dictation?: Dictation
  models?: ChatModelChoice[]
  default_model?: string | null
}

export type Dictation = {
  usable: boolean
  source: 'workspace' | 'platform' | 'none'
  max_seconds: number
  max_bytes: number
}

export const TRANSCRIPTION_TIMEOUT_MS = 90_000

export type Transcription = { text: string; seconds: number }

export function postTranscription(
  workspaceId: string,
  clip: Blob,
  signal: AbortSignal,
): Promise<Transcription> {
  const form = new FormData()
  form.append('audio', clip, 'dictation.webm')
  return apiUpload<Transcription>({
    path: apiPaths.assistantTranscribe(workspaceId),
    form,
    auth: 'required',
    timeoutMs: TRANSCRIPTION_TIMEOUT_MS,
    signal,
  })
}

export function getAssistant(workspaceId: string): Promise<AssistantState> {
  return apiJson<AssistantState>({
    path: apiPaths.workspaceAssistant(workspaceId),
    auth: 'required',
  })
}

export function putAssistant(workspaceId: string, enabled: boolean): Promise<AssistantState> {
  return apiJson<AssistantState>({
    path: apiPaths.workspaceAssistant(workspaceId),
    method: 'PUT',
    body: { enabled },
    auth: 'required',
  })
}

export type ChatState = 'active' | 'paused' | 'ended'

export type Session = {
  id: string
  workspace_id: string
  title: string
  state: ChatState
  pause_reason: string | null
  spent_usd: string
  created_at: string
  last_activity_at: string
}

export type RawPart = {
  seq: number
  turn_id: string | null
  role: 'person' | 'assistant'
  agent: string | null
  kind: string
  body: Record<string, unknown>
  created_at: string
  answers_seq?: number | null
}

export type ChatContext = { destination: string; params: Record<string, string> }

export const SESSIONS_PAGE = 30
export const PARTS_PAGE = 200

export function getSessions(
  workspaceId: string,
  before: string | undefined,
): Promise<{ items: Session[] }> {
  return apiJson<{ items: Session[] }>({
    path: apiPaths.assistantSessions(workspaceId, { limit: SESSIONS_PAGE, before }),
    auth: 'required',
  })
}

export function postSession(
  workspaceId: string,
  text: string,
  context: ChatContext | null,
  choice: ChatChoice = NORMAL_CHOICE,
): Promise<Session> {
  return apiJson<Session>({
    path: apiPaths.assistantSessions(workspaceId),
    method: 'POST',
    body: {
      text,
      ...(context === null ? {} : { context }),
      ...choiceBody(choice),
    },
    auth: 'required',
  })
}

export function getSession(id: string): Promise<Session> {
  return apiJson<Session>({ path: apiPaths.assistantSession(id), auth: 'required' })
}

export function renameSession(id: string, title: string): Promise<Session> {
  return apiJson<Session>({
    path: apiPaths.assistantSession(id),
    method: 'PATCH',
    body: { title },
    auth: 'required',
  })
}

export function deleteSession(id: string): Promise<void> {
  return apiVoid({ path: apiPaths.assistantSession(id), method: 'DELETE', auth: 'required' })
}

export function postMessage(
  id: string,
  text: string,
  context: ChatContext | null,
  choice: ChatChoice = NORMAL_CHOICE,
): Promise<{ seq: number }> {
  return apiJson<{ seq: number }>({
    path: apiPaths.assistantMessages(id),
    method: 'POST',
    body: {
      text,
      ...(context === null ? {} : { context }),
      ...choiceBody(choice),
    },
    auth: 'required',
  })
}

export function stopSession(id: string): Promise<void> {
  return apiVoid({ path: apiPaths.assistantStop(id), method: 'POST', auth: 'required' })
}

export function getParts(id: string, after: number): Promise<{ items: RawPart[] }> {
  return apiJson<{ items: RawPart[] }>({
    path: apiPaths.assistantMessages(id, { after, limit: PARTS_PAGE }),
    auth: 'required',
  })
}

export function openStream(
  id: string,
  after: number,
  signal: AbortSignal,
): Promise<ReadableStream<Uint8Array>> {
  return apiStream({ path: apiPaths.assistantStream(id, after), auth: 'required', signal })
}
