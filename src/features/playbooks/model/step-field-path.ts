import { STEP_MODULES, type StepModule } from './step-draft'

export type StepFieldPath = {
  stepIndex: number
  module: StepModule | null
  field: string | null
  argvIndex: number | null
}

function asIndex(segment: string | undefined): number | null {
  if (segment === undefined || !/^\d+$/.test(segment)) return null
  return Number(segment)
}

function asModule(segment: string | undefined): StepModule | null {
  return STEP_MODULES.find((module) => module === segment) ?? null
}

export function parseStepFieldPath(field: string): StepFieldPath | null {
  const segments = field.split('.')
  if (segments[0] !== 'steps') return null

  const stepIndex = asIndex(segments[1])
  if (stepIndex === null) return null

  const bare = { stepIndex, module: null, field: null, argvIndex: null }
  if (segments.length === 2) return bare

  if (segments[2] === 'context') {
    const key = segments.slice(3).join('.')
    return key === '' ? null : { stepIndex, module: null, field: `context.${key}`, argvIndex: null }
  }

  if (segments[2] !== 'payload') return null
  if (segments.length === 3) return bare

  const module = asModule(segments[3])
  if (module === null) return null

  const fieldName = segments[4]
  if (fieldName === undefined) return null

  if (module === 'command' && fieldName === 'argv' && segments.length === 6) {
    const argvIndex = asIndex(segments[5])
    if (argvIndex === null) return null
    return { stepIndex, module, field: 'argv', argvIndex }
  }

  if (segments.length !== 5) return null
  return { stepIndex, module, field: fieldName, argvIndex: null }
}
