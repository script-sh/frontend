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
  state: z.enum(['present', 'absent', 'latest', 'purged']),
  version: z.string(),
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

const presence = z.enum(['present', 'absent'])
const required = (key: string) => z.string().refine((value) => value.trim() !== '', key)

const fileDraftSchema = z.object({
  module: z.literal('file'),
  path: required('validation.required'),
  content: z.string(),
  state: presence,
  mode: z.string(),
  owner: z.string(),
})

const lineInFileDraftSchema = z.object({
  module: z.literal('line_in_file'),
  path: required('validation.required'),
  line: required('playbooks.validation.lineRequired'),
  state: presence,
})

const serviceDraftSchema = z
  .object({
    module: z.literal('service'),
    name: required('playbooks.validation.nameRequired'),
    state: z.enum(['', 'started', 'stopped', 'restarted', 'reloaded']),
    enabled: z.enum(['', 'enabled', 'disabled']),
  })
  .superRefine((service, ctx) => {
    if (service.state === '' && service.enabled === '') {
      ctx.addIssue({
        code: 'custom',
        message: 'playbooks.validation.serviceNeedsAction',
        path: ['state'],
      })
    }
  })

const userDraftSchema = z.object({
  module: z.literal('user'),
  name: required('playbooks.validation.nameRequired'),
  state: presence,
  system: z.boolean(),
  shell: z.string(),
  home: z.string(),
  groups: z.string(),
})

const downloadDraftSchema = z.object({
  module: z.literal('download'),
  url: z
    .string()
    .refine((url) => url.trim().startsWith('https://'), 'playbooks.validation.httpsRequired'),
  path: required('validation.required'),
  sha256: z
    .string()
    .refine(
      (digest) => /^[0-9a-f]{64}$/i.test(digest.trim()),
      'playbooks.validation.sha256Invalid',
    ),
  mode: z.string(),
  owner: z.string(),
})

const sysctlDraftSchema = z.object({
  module: z.literal('sysctl'),
  key: required('playbooks.validation.keyRequired'),
  value: required('playbooks.validation.valueRequired'),
})

const positiveOrEmpty = z
  .string()
  .refine(
    (value) => value.trim() === '' || /^[1-9][0-9]*$/.test(value.trim()),
    'playbooks.validation.positiveNumber',
  )

const groupDraftSchema = z.object({
  module: z.literal('group'),
  name: required('playbooks.validation.nameRequired'),
  state: presence,
  system: z.boolean(),
})

const assertDraftSchema = z
  .object({
    module: z.literal('assert'),
    arch: z.string(),
    commands: z.string(),
    minFreeMb: positiveOrEmpty,
    path: z.string(),
    minMemoryMb: positiveOrEmpty,
  })
  .superRefine((draft, ctx) => {
    const checks = [draft.arch, draft.commands, draft.minFreeMb, draft.minMemoryMb]
    if (checks.every((value) => value.trim() === '')) {
      ctx.addIssue({
        code: 'custom',
        message: 'playbooks.validation.assertNeedsCheck',
        path: ['arch'],
      })
    }
  })

const cronDraftSchema = z.object({
  module: z.literal('cron'),
  name: z
    .string()
    .refine(
      (name) => /^[a-z0-9][a-z0-9-]{0,63}$/.test(name.trim()),
      'playbooks.validation.cronName',
    ),
  schedule: required('playbooks.validation.scheduleRequired'),
  command: required('playbooks.validation.commandRequired'),
  user: z.string(),
  state: presence,
})

const templateDraftSchema = z.object({
  module: z.literal('template'),
  path: required('validation.required'),
  content: z.string(),
  mode: z.string(),
  owner: z.string(),
})

export const stepPayloadDraftSchema = z.discriminatedUnion('module', [
  packageDraftSchema,
  directoryDraftSchema,
  commandDraftSchema,
  rawShellDraftSchema,
  fileDraftSchema,
  lineInFileDraftSchema,
  serviceDraftSchema,
  userDraftSchema,
  downloadDraftSchema,
  sysctlDraftSchema,
  groupDraftSchema,
  assertDraftSchema,
  cronDraftSchema,
  templateDraftSchema,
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
  targets: z.array(z.enum(OS_TARGETS)).optional(),
  osTarget: z.enum(OS_TARGETS).nullable().optional(),
  steps: z.array(
    z.object({
      payload: z.discriminatedUnion('module', [
        z.object({
          module: z.literal('package'),
          name: z.string(),
          state: z.enum(['present', 'absent', 'latest', 'purged']),
          version: z.string().optional(),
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
        z.object({
          module: z.literal('file'),
          path: z.string(),
          content: z.string(),
          state: z.enum(['present', 'absent']),
          mode: z.string(),
          owner: z.string(),
        }),
        z.object({
          module: z.literal('line_in_file'),
          path: z.string(),
          line: z.string(),
          state: z.enum(['present', 'absent']),
        }),
        z.object({
          module: z.literal('service'),
          name: z.string(),
          state: z.enum(['', 'started', 'stopped', 'restarted', 'reloaded']),
          enabled: z.enum(['', 'enabled', 'disabled']),
        }),
        z.object({
          module: z.literal('user'),
          name: z.string(),
          state: z.enum(['present', 'absent']),
          system: z.boolean(),
          shell: z.string(),
          home: z.string(),
          groups: z.string(),
        }),
        z.object({
          module: z.literal('download'),
          url: z.string(),
          path: z.string(),
          sha256: z.string(),
          mode: z.string(),
          owner: z.string(),
        }),
        z.object({ module: z.literal('sysctl'), key: z.string(), value: z.string() }),
        z.object({
          module: z.literal('group'),
          name: z.string(),
          state: z.enum(['present', 'absent']),
          system: z.boolean(),
        }),
        z.object({
          module: z.literal('assert'),
          arch: z.string(),
          commands: z.string(),
          minFreeMb: z.string(),
          path: z.string(),
          minMemoryMb: z.string(),
        }),
        z.object({
          module: z.literal('cron'),
          name: z.string(),
          schedule: z.string(),
          command: z.string(),
          user: z.string(),
          state: z.enum(['present', 'absent']),
        }),
        z.object({
          module: z.literal('template'),
          path: z.string(),
          content: z.string(),
          mode: z.string(),
          owner: z.string(),
        }),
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
  state: { title: string; targets: readonly OsTargetValue[]; steps: readonly StepDraft[] },
  mode: 'create' | 'edit',
): MirrorIssue[] {
  const issues: MirrorIssue[] = []

  if (mode === 'create') {
    const parsed = playbookTitleSchema.safeParse(state.title)
    for (const issue of parsed.success ? [] : parsed.error.issues) {
      issues.push({ field: 'title', messageKey: issue.message })
    }
  }

  if (state.targets.length === 0) {
    issues.push({ field: 'os_target', messageKey: 'playbooks.editor.noTargets' })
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
