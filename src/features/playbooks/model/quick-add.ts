import { newStepDraft, type StepDraft } from './step-draft'

export type QuickAddResult =
  | { kind: 'empty' }
  | { kind: 'step'; step: StepDraft }
  | { kind: 'unknown-keyword' }
  | { kind: 'wrong-surface'; keyword: 'command' | 'raw_shell' }
  | { kind: 'missing-value'; keyword: 'package' | 'directory' }

const SURROUNDING_SPACE = /^[ \t]+|[ \t]+$/g
const FIRST_SPACE = /[ \t]/

function withoutSurroundingSpace(value: string): string {
  return value.replace(SURROUNDING_SPACE, '')
}

function packageStep(name: string): StepDraft {
  const step = newStepDraft('package')
  return { ...step, payload: { module: 'package', name, state: 'present', version: '' } }
}

function directoryStep(path: string): StepDraft {
  const step = newStepDraft('directory')
  return { ...step, payload: { module: 'directory', path, state: 'present', mode: '', owner: '' } }
}

export function parseQuickAdd(line: string): QuickAddResult {
  const stripped = withoutSurroundingSpace(line)
  if (stripped === '') return { kind: 'empty' }

  const boundary = stripped.search(FIRST_SPACE)
  const keyword = boundary === -1 ? stripped : stripped.slice(0, boundary)
  const value = boundary === -1 ? '' : withoutSurroundingSpace(stripped.slice(boundary))

  if (keyword === 'command' || keyword === 'raw_shell') return { kind: 'wrong-surface', keyword }
  if (keyword !== 'package' && keyword !== 'directory') return { kind: 'unknown-keyword' }
  if (value === '') return { kind: 'missing-value', keyword }

  return {
    kind: 'step',
    step: keyword === 'package' ? packageStep(value) : directoryStep(value),
  }
}
