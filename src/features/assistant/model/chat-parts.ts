import { z } from 'zod'
import {
  type ChatChoice,
  type ChatContext,
  type ChatMode,
  type Effort,
  type ModelRef,
  NORMAL_CHOICE,
  type RawPart,
} from '../api/assistant'
import { type CardValue, parseCard } from './cards'
import { isDestination, strictParams } from './destinations'
import {
  type ChartValue,
  parseChart,
  parseTable,
  suggestionsBody,
  type TableValue,
} from './display-parts'

export type Via = 'history' | 'stream'

type PartBase = {
  seq: number
  turnId: string | null
  role: 'person' | 'assistant'
  agent: string | null
  createdAt: number | null
}

type PartBody =
  | {
      kind: 'text'
      text: string
      context: ChatContext | null
      mode: ChatMode
      targets: readonly string[] | null
      model: ModelRef | null
      effort: Effort | null
    }
  | { kind: 'handoff'; to: string; task: string }
  | {
      kind: 'tool'
      capability: string
      input: unknown
      outcome: 'ok' | 'refused'
      code: string | null
      local: boolean
    }
  | { kind: 'card'; value: CardValue }
  | {
      kind: 'navigate'
      destination: unknown
      params: unknown
      label: string
      focus: unknown
      auto: boolean
    }
  | { kind: 'suggestions'; items: string[] }
  | { kind: 'chart'; chart: ChartValue }
  | { kind: 'table'; table: TableValue }
  | { kind: 'paused'; reason: string }
  | { kind: 'stopped' }
  | { kind: 'error'; code: string }
  | { kind: 'done' }
  | { kind: 'unknown' }

export type ParsedPart = PartBase & PartBody

export type HeldPart = ParsedPart & { via: Via; optimistic: boolean; answersSeq: number | null }

export type ChatParts = { parts: HeldPart[]; cursor: number }

export const EMPTY_PARTS: ChatParts = { parts: [], cursor: 0 }

const TERMINAL_KINDS: ReadonlySet<string> = new Set(['done', 'paused', 'stopped', 'error'])

export function isTerminal(part: { kind: string; role: string }): boolean {
  return part.role === 'assistant' && TERMINAL_KINDS.has(part.kind)
}

const schema1 = z.literal(1)

const textBody = z.object({
  schema: schema1,
  text: z.string(),
  context: z.unknown().optional(),
  mode: z.enum(['ask', 'playbook', 'normal']).optional().catch(undefined),
  targets: z.array(z.string()).optional().catch(undefined),
  model: z
    .union([
      z.object({ platform: z.literal(true) }).transform((): ModelRef => ({ platform: true })),
      z
        .object({ provider_id: z.string(), id: z.string() })
        .transform((ref): ModelRef => ({ provider_id: ref.provider_id, id: ref.id })),
    ])
    .optional()
    .catch(undefined),
  effort: z.enum(['low', 'medium', 'high']).optional().catch(undefined),
})
const handoffBody = z.object({ schema: schema1, to: z.string(), task: z.string() })
const toolBody = z.object({
  schema: schema1,
  capability: z.string(),
  input: z.unknown(),
  outcome: z.enum(['ok', 'refused']),
  code: z.string().nullish(),
  local: z.boolean().optional(),
})
const cardBody = z.object({ schema: schema1, card: z.string(), params: z.unknown() })
const navigateBody = z.object({
  schema: schema1,
  destination: z.unknown(),
  params: z.unknown(),
  label: z.string(),
  focus: z.unknown().optional(),
  auto: z.boolean().optional(),
})
const pausedBody = z.object({ schema: schema1, reason: z.string() })
const errorBody = z.object({ schema: schema1, code: z.string() })
const emptyBody = z.object({ schema: schema1 })

function contextOf(raw: unknown): ChatContext | null {
  if (typeof raw !== 'object' || raw === null) return null
  const { destination, params } = raw as { destination?: unknown; params?: unknown }
  if (!isDestination(destination)) return null
  const checked = strictParams(destination, params)
  return checked === null ? null : { destination, params: checked }
}

function parsedBody(raw: RawPart): PartBody | null {
  const assistantOnly = raw.role === 'assistant'
  if (raw.kind === 'text') {
    const body = textBody.safeParse(raw.body)
    return body.success
      ? {
          kind: 'text',
          text: body.data.text,
          context: contextOf(body.data.context),
          mode: body.data.mode ?? 'normal',
          targets: body.data.targets ?? null,
          model: body.data.model ?? null,
          effort: body.data.effort ?? null,
        }
      : null
  }
  if (!assistantOnly) return null
  switch (raw.kind) {
    case 'handoff': {
      const body = handoffBody.safeParse(raw.body)
      return body.success ? { kind: 'handoff', to: body.data.to, task: body.data.task } : null
    }
    case 'tool': {
      const body = toolBody.safeParse(raw.body)
      return body.success
        ? {
            kind: 'tool',
            capability: body.data.capability,
            input: body.data.input,
            outcome: body.data.outcome,
            code: body.data.code ?? null,
            local: body.data.local === true,
          }
        : null
    }
    case 'card': {
      const body = cardBody.safeParse(raw.body)
      const value = body.success ? parseCard(body.data.card, body.data.params) : null
      return value === null ? null : { kind: 'card', value }
    }
    case 'navigate': {
      const body = navigateBody.safeParse(raw.body)
      return body.success
        ? {
            kind: 'navigate',
            destination: body.data.destination,
            params: body.data.params,
            label: body.data.label,
            focus: body.data.focus,
            auto: body.data.auto === true,
          }
        : null
    }
    case 'suggestions': {
      const body = suggestionsBody.safeParse(raw.body)
      return body.success ? { kind: 'suggestions', items: body.data.items } : null
    }
    case 'chart': {
      const chart = parseChart(raw.body)
      return chart === null ? null : { kind: 'chart', chart }
    }
    case 'table': {
      const table = parseTable(raw.body)
      return table === null ? null : { kind: 'table', table }
    }
    case 'paused': {
      const body = pausedBody.safeParse(raw.body)
      return body.success ? { kind: 'paused', reason: body.data.reason } : null
    }
    case 'error': {
      const body = errorBody.safeParse(raw.body)
      return body.success ? { kind: 'error', code: body.data.code } : null
    }
    case 'stopped':
      return emptyBody.safeParse(raw.body).success ? { kind: 'stopped' } : null
    case 'done':
      return emptyBody.safeParse(raw.body).success ? { kind: 'done' } : null
    default:
      return null
  }
}

function timestampOf(value: unknown): number | null {
  if (typeof value !== 'string') return null
  const time = Date.parse(value)
  return Number.isFinite(time) ? time : null
}

export function parsePart(raw: RawPart): ParsedPart {
  const base: PartBase = {
    seq: raw.seq,
    turnId: raw.turn_id,
    role: raw.role,
    agent: raw.agent,
    createdAt: timestampOf(raw.created_at),
  }
  const body = parsedBody(raw)
  return body === null ? { ...base, kind: 'unknown' } : { ...base, ...body }
}

function answersSeqOf(raw: RawPart): number | null {
  return typeof raw.answers_seq === 'number' && Number.isInteger(raw.answers_seq)
    ? raw.answers_seq
    : null
}

export function mergeParts(current: ChatParts, incoming: readonly RawPart[], via: Via): ChatParts {
  const bySeq = new Map<number, HeldPart>(current.parts.map((part) => [part.seq, part]))
  let cursor = current.cursor
  for (const raw of incoming) {
    const existing = bySeq.get(raw.seq)
    if (existing === undefined || existing.optimistic) {
      bySeq.set(raw.seq, {
        ...parsePart(raw),
        via,
        optimistic: false,
        answersSeq: answersSeqOf(raw),
      })
    }
    cursor = Math.max(cursor, raw.seq)
  }
  const parts = [...bySeq.values()].sort((a, b) => a.seq - b.seq)
  return { parts, cursor }
}

export function mergeOptimistic(
  current: ChatParts,
  seq: number,
  text: string,
  context: ChatContext | null,
  choice: ChatChoice = NORMAL_CHOICE,
): ChatParts {
  if (current.parts.some((part) => part.seq === seq)) return current
  const optimistic: HeldPart = {
    seq,
    turnId: null,
    role: 'person',
    agent: null,
    createdAt: null,
    kind: 'text',
    text,
    context,
    mode: choice.mode,
    targets: choice.mode === 'playbook' ? (choice.targets ?? null) : null,
    model: choice.model ?? null,
    effort: choice.effort ?? null,
    via: 'history',
    optimistic: true,
    answersSeq: null,
  }
  const parts = [...current.parts, optimistic].sort((a, b) => a.seq - b.seq)
  return { parts, cursor: current.cursor }
}
