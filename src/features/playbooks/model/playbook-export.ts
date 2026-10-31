import { z } from 'zod'
import type {
  OsTargetValue,
  PlaybookResponse,
  StepContextJson,
  StepPayloadJson,
} from '../api/types'
import { asTargets } from './os-target'
import { type EditorState, STEP_MODULES, type StepDraft } from './step-draft'
import { fromPayloadJson } from './step-serialise'

export const EXPORT_FORMAT = 'script.sh/playbook'
export const EXPORT_VERSION = 1

export type PlaybookExport = {
  format: typeof EXPORT_FORMAT
  version: typeof EXPORT_VERSION
  title: string
  targets: string[]
  context: StepContextJson
  steps: { payload: StepPayloadJson; context?: StepContextJson }[]
}

export function exportPlaybook(playbook: PlaybookResponse): PlaybookExport {
  const version = playbook.current_version
  return {
    format: EXPORT_FORMAT,
    version: EXPORT_VERSION,
    title: playbook.title,
    targets: version.targets,
    context: version.context,
    steps: version.steps.map((step) =>
      Object.keys(step.context).length === 0
        ? { payload: step.payload }
        : { payload: step.payload, context: step.context },
    ),
  }
}

export function exportFileName(title: string): string {
  const slug = title
    .normalize('NFKD')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
  return `${slug.length > 0 ? slug : 'playbook'}.playbook.json`
}

const importSchema = z.object({
  format: z.literal(EXPORT_FORMAT),
  version: z.literal(EXPORT_VERSION),
  title: z.string(),
  targets: z.array(z.string()).optional(),
  os_target: z.string().optional(),
  steps: z
    .array(
      z.object({
        payload: z.looseObject({ module: z.enum(STEP_MODULES as [string, ...string[]]) }),
        context: z.record(z.string(), z.unknown()).optional(),
      }),
    )
    .min(1),
})

export type ImportResult =
  | { ok: true; state: EditorState }
  | { ok: false; reason: 'notJson' | 'notAPlaybook' }

export function draftsOf(
  steps: readonly { payload: StepPayloadJson; context?: StepContextJson }[],
): StepDraft[] {
  return steps.map((step) => ({
    key: crypto.randomUUID(),
    payload: fromPayloadJson(step.payload),
    context:
      step.context === undefined || Object.keys(step.context).length === 0 ? null : step.context,
    hashId: null,
  }))
}

export function importPlaybook(text: string): ImportResult {
  let parsed: unknown
  try {
    parsed = JSON.parse(text)
  } catch {
    return { ok: false, reason: 'notJson' }
  }
  const document = importSchema.safeParse(parsed)
  if (!document.success) return { ok: false, reason: 'notAPlaybook' }
  return {
    ok: true,
    state: {
      title: document.data.title,
      targets: asTargets(
        document.data.targets ?? (document.data.os_target ? [document.data.os_target] : []),
      ),
      steps: draftsOf(
        document.data.steps as { payload: StepPayloadJson; context?: StepContextJson }[],
      ),
    },
  }
}

export function duplicateOf(playbook: PlaybookResponse, title: string): EditorState {
  const targets: OsTargetValue[] = asTargets(playbook.current_version.targets)
  return {
    title,
    targets,
    steps: draftsOf(
      playbook.current_version.steps.map((step) => ({
        payload: step.payload,
        context: step.context,
      })),
    ),
  }
}
