'use client'

import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useCallback, useState } from 'react'
import { routes } from '@/shared/config/routes'
import { useRouter } from '@/shared/i18n/navigation'
import { ApiError } from '@/shared/lib/http/api-error'
import { normalizeThrown } from '@/shared/lib/http/normalize-error'
import { queryKeys } from '@/shared/lib/query/query-keys'
import { postPlaybook } from '../api/create-playbook'
import { postPlaybookDelete } from '../api/delete-playbook'
import { postVersion } from '../api/mint-version'
import { patchPlaybook } from '../api/rename-playbook'
import type { NewPlaybookRequest, NewVersionRequest } from '../api/types'
import { exceedsBodyLimit } from './body-size'
import {
  type PlaybookErrorView,
  type PlaybookFieldTarget,
  type StepIssueView,
  toPlaybookErrorView,
} from './playbook-error'
import { playbookQueryOptions } from './queries'
import { validateEditorState } from './schemas'
import { parseStepFieldPath } from './step-field-path'
import { toNewPlaybookRequest, toNewVersionRequest } from './step-serialise'
import type { DraftMode, PlaybookDraft } from './use-playbook-draft'

export type PublishNotice =
  | { kind: 'published'; versionNumber: number }
  | { kind: 'unchanged' }
  | { kind: 'serverMoved' }
  | { kind: 'renamed' }

export type FieldMessage = { messageKey: string | null; message: string | null }

export type EditorErrors = {
  formKey: string | null
  fields: Partial<Record<PlaybookFieldTarget, FieldMessage>>
  steps: StepIssueView[]
  panel: 'forbidden' | 'gone' | null
}

const NO_ERRORS: EditorErrors = { formKey: null, fields: {}, steps: [], panel: null }

function fromErrorView(view: PlaybookErrorView): EditorErrors {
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

function fromMirror(issues: ReturnType<typeof validateEditorState>): EditorErrors {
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

export type PlaybookEditor = {
  errors: EditorErrors
  notice: PublishNotice | null
  publishing: boolean
  renaming: boolean
  deleting: boolean
  deleteError: FieldMessage | null
  publish(): void
  rename(title: string): void
  remove(confirmTitle: string): void
  dismissNotice(): void
}

export function usePlaybookEditor(args: {
  mode: DraftMode
  playbookId: string | null
  draft: PlaybookDraft
}): PlaybookEditor {
  const { mode, playbookId, draft } = args
  const queryClient = useQueryClient()
  const router = useRouter()

  const [errors, setErrors] = useState<EditorErrors>(NO_ERRORS)
  const [notice, setNotice] = useState<PublishNotice | null>(null)
  const [publishing, setPublishing] = useState(false)

  const dismissNotice = useCallback(() => setNotice(null), [])

  const publish = useCallback(() => {
    if (publishing) return

    const issues = validateEditorState(draft.state, mode)
    if (issues.length > 0) {
      setErrors(fromMirror(issues))
      return
    }
    setErrors(NO_ERRORS)

    const osTarget = draft.state.osTarget
    if (osTarget === null) return

    const body: NewPlaybookRequest | NewVersionRequest =
      mode === 'create'
        ? toNewPlaybookRequest({ title: draft.state.title, osTarget, steps: draft.state.steps })
        : toNewVersionRequest({ osTarget, steps: draft.state.steps })

    if (exceedsBodyLimit(body)) {
      setErrors({ ...NO_ERRORS, formKey: 'playbooks.validation.bodyTooLarge' })
      return
    }

    setPublishing(true)
    setNotice(null)
    draft.onPublishStarted()

    void (async () => {
      try {
        if (mode === 'edit' && playbookId !== null) {
          const fresh = await queryClient.fetchQuery(playbookQueryOptions(playbookId))
          if (fresh.current_version.version_number !== draft.baseVersionNumber) {
            draft.onServerMoved(fresh)
            setNotice({ kind: 'serverMoved' })
            return
          }
        }

        if (mode === 'create') {
          const created = await postPlaybook(body as NewPlaybookRequest)
          queryClient.setQueryData(queryKeys.playbook(created.id), created)
          void queryClient.invalidateQueries({ queryKey: ['playbooks'] })
          draft.onPublished({
            steps: created.current_version.steps,
            osTarget: created.current_version.os_target,
            versionNumber: created.current_version.version_number,
          })
          router.replace(routes.playbook(created.id))
          return
        }

        if (playbookId === null) return
        const minted = await postVersion(playbookId, body as NewVersionRequest)
        void queryClient.invalidateQueries({ queryKey: queryKeys.playbook(playbookId) })
        void queryClient.invalidateQueries({ queryKey: ['playbook-versions', playbookId] })
        void queryClient.invalidateQueries({ queryKey: ['playbooks'] })
        draft.onPublished({
          steps: minted.steps,
          osTarget: minted.os_target,
          versionNumber: minted.version_number,
        })
        setNotice({ kind: 'published', versionNumber: minted.version_number })
      } catch (cause) {
        const error = ApiError.is(cause) ? cause : normalizeThrown(cause)
        draft.onPublishFailed()
        const view = toPlaybookErrorView(error, 'publish')
        if (view.kind === 'unchanged') setNotice({ kind: 'unchanged' })
        else setErrors(fromErrorView(view))
      } finally {
        setPublishing(false)
      }
    })()
  }, [draft, mode, playbookId, publishing, queryClient, router])

  const renameMutation = useMutation({
    mutationFn: (title: string) => {
      if (playbookId === null) return Promise.reject(new Error('rename needs a playbook'))
      return patchPlaybook(playbookId, { title })
    },
    onSuccess: (renamed) => {
      draft.onRenamed(renamed.title)
      if (playbookId !== null) {
        void queryClient.invalidateQueries({ queryKey: queryKeys.playbook(playbookId) })
      }
      void queryClient.invalidateQueries({ queryKey: ['playbooks'] })
      setNotice({ kind: 'renamed' })
    },
    onError: (cause) => {
      const error = ApiError.is(cause) ? cause : normalizeThrown(cause)
      setErrors(fromErrorView(toPlaybookErrorView(error, 'mutation')))
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (confirmTitle: string) => {
      if (playbookId === null) return Promise.reject(new Error('delete needs a playbook'))
      return postPlaybookDelete(playbookId, { confirm_title: confirmTitle })
    },
    onSuccess: () => {
      if (playbookId !== null) {
        queryClient.removeQueries({ queryKey: queryKeys.playbook(playbookId) })
        queryClient.removeQueries({ queryKey: ['playbook-versions', playbookId] })
      }
      void queryClient.invalidateQueries({ queryKey: ['playbooks'] })
      draft.onDeleted()
      router.replace(routes.home())
    },
  })

  const deleteView =
    deleteMutation.error === null
      ? null
      : fromErrorView(
          toPlaybookErrorView(
            ApiError.is(deleteMutation.error)
              ? deleteMutation.error
              : normalizeThrown(deleteMutation.error),
            'mutation',
          ),
        )

  return {
    errors,
    notice,
    publishing,
    renaming: renameMutation.isPending,
    deleting: deleteMutation.isPending,
    deleteError:
      deleteView === null
        ? null
        : (deleteView.fields.confirm_title ??
          (deleteView.formKey === null ? null : { messageKey: deleteView.formKey, message: null })),
    publish,
    rename: (title: string) => renameMutation.mutate(title),
    remove: (confirmTitle: string) => deleteMutation.mutate(confirmTitle),
    dismissNotice,
  }
}
