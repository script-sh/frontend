import type { StepContextJson, StepResponse, VersionResponse } from '../api/types'
import { sameTargets } from './os-target'

export type StepChange =
  | { kind: 'kept'; step: StepResponse; baseIndex: number; headIndex: number }
  | { kind: 'added'; step: StepResponse; headIndex: number }
  | { kind: 'removed'; step: StepResponse; baseIndex: number }

export type ContextChange = { key: string; before: string | null; after: string | null }

export type VersionDiff = {
  steps: StepChange[]
  targets: { before: string[]; after: string[] } | null
  context: ContextChange[]
  added: number
  removed: number
}

function canonical(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`
  if (value !== null && typeof value === 'object') {
    const entries = Object.entries(value).sort(([left], [right]) => (left < right ? -1 : 1))
    return `{${entries.map(([key, entry]) => `${JSON.stringify(key)}:${canonical(entry)}`).join(',')}}`
  }
  return JSON.stringify(value)
}

export function stepIdentity(step: StepResponse): string {
  return `${step.hash_id}|${canonical(step.context)}`
}

export function diffSteps(
  base: readonly StepResponse[],
  head: readonly StepResponse[],
): StepChange[] {
  const baseIds = base.map(stepIdentity)
  const headIds = head.map(stepIdentity)
  const rows = baseIds.length + 1
  const columns = headIds.length + 1
  const common: number[] = new Array(rows * columns).fill(0)
  const at = (row: number, column: number): number => common[row * columns + column] ?? 0

  for (let row = baseIds.length - 1; row >= 0; row -= 1) {
    for (let column = headIds.length - 1; column >= 0; column -= 1) {
      common[row * columns + column] =
        baseIds[row] === headIds[column]
          ? at(row + 1, column + 1) + 1
          : Math.max(at(row + 1, column), at(row, column + 1))
    }
  }

  const changes: StepChange[] = []
  let row = 0
  let column = 0
  while (row < base.length || column < head.length) {
    const baseStep = base[row]
    const headStep = head[column]
    if (baseStep !== undefined && headStep !== undefined && baseIds[row] === headIds[column]) {
      changes.push({ kind: 'kept', step: headStep, baseIndex: row, headIndex: column })
      row += 1
      column += 1
    } else if (
      baseStep !== undefined &&
      (headStep === undefined || at(row + 1, column) >= at(row, column + 1))
    ) {
      changes.push({ kind: 'removed', step: baseStep, baseIndex: row })
      row += 1
    } else if (headStep !== undefined) {
      changes.push({ kind: 'added', step: headStep, headIndex: column })
      column += 1
    }
  }
  return changes
}

function contextEntries(context: StepContextJson): Map<string, string> {
  return new Map(Object.entries(context).map(([key, value]) => [key, canonical(value)]))
}

export function diffContext(base: StepContextJson, head: StepContextJson): ContextChange[] {
  const before = contextEntries(base)
  const after = contextEntries(head)
  const keys = [...new Set([...before.keys(), ...after.keys()])].sort()
  return keys
    .filter((key) => before.get(key) !== after.get(key))
    .map((key) => ({ key, before: before.get(key) ?? null, after: after.get(key) ?? null }))
}

export type DiffSide = {
  steps: readonly StepResponse[]
  targets: string[]
  context: StepContextJson
}

export function diffVersions(base: VersionResponse, head: VersionResponse): VersionDiff {
  return diffParts(base, head)
}

export function diffParts(base: DiffSide, head: DiffSide): VersionDiff {
  const steps = diffSteps(base.steps, head.steps)
  return {
    steps,
    targets: sameTargets(base.targets, head.targets)
      ? null
      : { before: base.targets, after: head.targets },
    context: diffContext(base.context, head.context),
    added: steps.filter((change) => change.kind === 'added').length,
    removed: steps.filter((change) => change.kind === 'removed').length,
  }
}
