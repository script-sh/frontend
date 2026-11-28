import type { StepPayloadJson, StepResponse } from '../api/types'

export type FieldChange = { field: string; before: string | null; after: string | null }

export function stepKey(payload: StepPayloadJson): string | null {
  switch (payload.module) {
    case 'package':
    case 'service':
    case 'user':
    case 'group':
    case 'cron':
      return `${payload.module}:${payload.name}`
    case 'directory':
    case 'file':
    case 'line_in_file':
    case 'download':
    case 'template':
      return `${payload.module}:${payload.path}`
    case 'sysctl':
      return `${payload.module}:${payload.key}`
    case 'assert':
      return payload.module
    case 'command':
    case 'raw_shell':
      return null
  }
}

function shown(value: unknown): string | null {
  if (value === undefined || value === null) return null
  if (Array.isArray(value)) return value.map((item) => shown(item) ?? '').join(' ')
  if (typeof value === 'object') return JSON.stringify(value)
  return String(value)
}

function entries(step: StepResponse): Map<string, string | null> {
  const fields = new Map<string, string | null>()
  for (const [field, value] of Object.entries(step.payload)) {
    if (field !== 'module') fields.set(field, shown(value))
  }
  for (const [field, value] of Object.entries(step.context)) {
    fields.set(`context.${field}`, shown(value))
  }
  return fields
}

export function fieldChanges(before: StepResponse, after: StepResponse): FieldChange[] {
  const left = entries(before)
  const right = entries(after)
  const fields = [...new Set([...left.keys(), ...right.keys()])]
  return fields
    .map((field) => ({ field, before: left.get(field) ?? null, after: right.get(field) ?? null }))
    .filter((change) => change.before !== change.after)
}

export type Unpaired =
  | { kind: 'kept'; step: StepResponse; baseIndex: number; headIndex: number }
  | { kind: 'added'; step: StepResponse; headIndex: number }
  | { kind: 'removed'; step: StepResponse; baseIndex: number }

export type Paired =
  | Unpaired
  | {
      kind: 'changed'
      step: StepResponse
      before: StepResponse
      baseIndex: number
      headIndex: number
      fields: FieldChange[]
    }

function soleByKey<T extends { step: StepResponse }>(changes: readonly T[]): Map<string, T> {
  const counts = new Map<string, number>()
  const found = new Map<string, T>()
  for (const change of changes) {
    const key = stepKey(change.step.payload)
    if (key === null) continue
    counts.set(key, (counts.get(key) ?? 0) + 1)
    found.set(key, change)
  }
  for (const [key, count] of counts) {
    if (count > 1) found.delete(key)
  }
  return found
}

export function pairSteps(changes: readonly Unpaired[]): Paired[] {
  const removed = soleByKey(
    changes.filter(
      (change): change is Extract<Unpaired, { kind: 'removed' }> => change.kind === 'removed',
    ),
  )
  const added = soleByKey(
    changes.filter(
      (change): change is Extract<Unpaired, { kind: 'added' }> => change.kind === 'added',
    ),
  )
  const partners = new Map<Unpaired, Extract<Unpaired, { kind: 'removed' }>>()
  for (const [key, addition] of added) {
    const removal = removed.get(key)
    if (removal !== undefined) partners.set(addition, removal)
  }
  const pairedRemovals = new Set<Unpaired>(partners.values())

  return changes.flatMap((change): Paired[] => {
    if (pairedRemovals.has(change)) return []
    const removal = partners.get(change)
    if (removal === undefined || change.kind !== 'added') return [change]
    return [
      {
        kind: 'changed',
        step: change.step,
        before: removal.step,
        baseIndex: removal.baseIndex,
        headIndex: change.headIndex,
        fields: fieldChanges(removal.step, change.step),
      },
    ]
  })
}
