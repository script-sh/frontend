import type { PlaybookErrorView, PlaybookFieldTarget, StepIssueView } from './playbook-error'
import type { validateEditorState } from './schemas'
import { parseStepFieldPath } from './step-field-path'

export type FieldMessage = { messageKey: string | null; message: string | null }

export type EditorErrors = {
  formKey: string | null
  fields: Partial<Record<PlaybookFieldTarget, FieldMessage>>
  steps: StepIssueView[]
  panel: 'forbidden' | 'gone' | null
}

export const NO_ERRORS: EditorErrors = { formKey: null, fields: {}, steps: [], panel: null }

export function fromErrorView(view: PlaybookErrorView): EditorErrors {
  switch (view.kind) {
    case 'form':
      return { ...NO_ERRORS, formKey: view.messageKey }
    case 'steps':
      return { ...NO_ERRORS, steps: view.issues }
    case 'field':
      return {
        ...NO_ERRORS,
        fields: { [view.field]: { messageKey: view.messageKey, message: view.message } },
      }
    case 'forbidden':
      return { ...NO_ERRORS, panel: 'forbidden' }
    case 'gone':
    case 'notFound':
      return { ...NO_ERRORS, panel: 'gone' }
    case 'unchanged':
      return NO_ERRORS
  }
}

export function fromMirror(issues: ReturnType<typeof validateEditorState>): EditorErrors {
  const errors: EditorErrors = { formKey: null, fields: {}, steps: [], panel: null }
  for (const issue of issues) {
    if (issue.field === 'title' || issue.field === 'os_target') {
      errors.fields[issue.field] = { messageKey: issue.messageKey, message: null }
      continue
    }
    if (issue.field === 'steps') {
      errors.formKey = issue.messageKey
      continue
    }
    const path = parseStepFieldPath(issue.field)
    if (path !== null) errors.steps.push({ path, messageKey: issue.messageKey, message: null })
  }
  return errors
}
