import { z } from 'zod'
import { MAX_STEPS_PER_VERSION, MAX_TITLE_LENGTH } from '@/shared/config/constants'
import type { OsTargetValue } from '../api/types'
import { OS_TARGETS } from './os-target'
import type { StepDraft, StepModule } from './step-draft'

export type MirrorIssue = { field: string; messageKey: string }

const argvDraftSchema = z.object({ key: z.string(), value: z.string() })

const stepContextSchema = z.looseObject({
  cwd: z.string().optional(),
  env: z.record(z.string(), z.string()).optional(),
  run_as: z.string().optional(),
  umask: z.string().optional(),
})

const packageDraftSchema = z.object({
  module: z.literal('package'),
  name: z.string().min(1, 'validation.required'),
  state: z.enum(['present', 'absent']),
})

const directoryDraftSchema = z.object({
  module: z.literal('directory'),
  path: z.string().min(1, 'validation.required'),
  state: z.enum(['present', 'absent']),
  mode: z.string(),
  owner: z.string(),
})

const commandDraftSchema = z.object({
  module: z.literal('command'),
  argv: z.array(argvDraftSchema).superRefine((argv, ctx) => {
    if (argv.length === 0 || (argv[0]?.value ?? '') === '') {
      ctx.addIssue({ code: 'custom', message: 'playbooks.validation.argvRequired', path: [0] })
    }
  }),
})

const rawShellDraftSchema = z.object({
  module: z.literal('raw_shell'),
  script: z.string().superRefine((script, ctx) => {
    if (script.trim() === '') {
      ctx.addIssue({ code: 'custom', message: 'playbooks.validation.scriptRequired' })
    }
  }),
})

export const stepPayloadDraftSchema = z.discriminatedUnion('module', [
  packageDraftSchema,
  directoryDraftSchema,
  commandDraftSchema,
  rawShellDraftSchema,
])

export const playbookTitleSchema = z.string().superRefine((title, ctx) => {
  const length = title.trim().length
  if (length === 0) {
    ctx.addIssue({ code: 'custom', message: 'validation.required' })
    return
  }
  if (length > MAX_TITLE_LENGTH) {
    ctx.addIssue({ code: 'custom', message: 'playbooks.validation.titleTooLong' })
  }
})

export const draftEnvelopeSchema = z.object({
  schema: z.literal(1),
  playbookId: z.string(),
  baseVersionNumber: z.number().nullable(),
  savedAt: z.number(),
  title: z.string().nullable(),
  osTarget: z.enum(OS_TARGETS).nullable(),
  steps: z.array(
    z.object({
      payload: z.discriminatedUnion('module', [
        z.object({
          module: z.literal('package'),
          name: z.string(),
          state: z.enum(['present', 'absent']),
        }),
        z.object({
          module: z.literal('directory'),
          path: z.string(),
          state: z.enum(['present', 'absent']),
          mode: z.string(),
          owner: z.string(),
        }),
        z.object({
          module: z.literal('command'),
          argv: z.array(z.object({ key: z.string(), value: z.string() })),
        }),
        z.object({ module: z.literal('raw_shell'), script: z.string() }),
      ]),
      context: stepContextSchema.nullable(),
      hashId: z.string().nullable(),
    }),
  ),
})

function stepFieldPath(index: number, module: StepModule, path: readonly PropertyKey[]): string {
  const base = `steps.${index}.payload.${module}`
  return path.length === 0 ? base : `${base}.${path.map(String).join('.')}`
}

export function validateEditorState(
  state: { title: string; osTarget: OsTargetValue | null; steps: readonly StepDraft[] },
  mode: 'create' | 'edit',
): MirrorIssue[] {
  const issues: MirrorIssue[] = []

  if (mode === 'create') {
    const parsed = playbookTitleSchema.safeParse(state.title)
    for (const issue of parsed.success ? [] : parsed.error.issues) {
      issues.push({ field: 'title', messageKey: issue.message })
    }
  }

  if (state.osTarget === null) {
    issues.push({ field: 'os_target', messageKey: 'playbooks.editor.unknownOsTarget' })
  }

  if (state.steps.length === 0) {
    issues.push({ field: 'steps', messageKey: 'playbooks.validation.stepsRequired' })
  } else if (state.steps.length > MAX_STEPS_PER_VERSION) {
    issues.push({ field: 'steps', messageKey: 'playbooks.validation.stepsTooMany' })
  }

  state.steps.forEach((step, index) => {
    const parsed = stepPayloadDraftSchema.safeParse(step.payload)
    if (parsed.success) return
    for (const issue of parsed.error.issues) {
      issues.push({
        field: stepFieldPath(index, step.payload.module, issue.path),
        messageKey: issue.message,
      })
    }
  })

  return issues
}
