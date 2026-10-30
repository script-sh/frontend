'use client'

import { useQueryClient } from '@tanstack/react-query'
import { useCallback, useState } from 'react'
import { useWorkspaceScope } from '@/features/workspaces'
import { routes } from '@/shared/config/routes'
import { useRouter } from '@/shared/i18n/navigation'
import { ApiError } from '@/shared/lib/http/api-error'
import { normalizeThrown } from '@/shared/lib/http/normalize-error'
import { queryKeys } from '@/shared/lib/query/query-keys'
import { postPlaybook } from '../api/create-playbook'
import { postVersion } from '../api/mint-version'
import type {
  NewPlaybookRequest,
  NewVersionRequest,
  PlaybookResponse,
  ValidateRequest,
} from '../api/types'
import { postValidate } from '../api/validate-steps'
import { exceedsBodyLimit } from './body-size'
import { type EditorErrors, fromErrorView, fromMirror, NO_ERRORS } from './editor-errors'
import { type GateFinding, gateStepIssues, readGateFinding } from './gate-findings'
import { toPlaybookErrorView } from './playbook-error'
import { playbookQueryOptions } from './queries'
import { validateEditorState } from './schemas'
import { toNewPlaybookRequest, toNewVersionRequest } from './step-serialise'
import type { DraftMode, PlaybookDraft } from './use-playbook-draft'

export type PublishNotice =
  | { kind: 'published'; versionNumber: number }
  | { kind: 'unchanged' }
  | { kind: 'serverMoved' }

export type CheckState =
  | { status: 'idle' }
  | { status: 'checking' }
  | { status: 'passed'; script: string; variables: string[] }
  | { status: 'failed'; findings: GateFinding[] }
  | { status: 'error'; error: ApiError }

export type PlaybookEditor = {
  errors: EditorErrors
  notice: PublishNotice | null
  publishing: boolean
  checkState: CheckState
  publish(): void
  check(): void
  dismissNotice(): void
}

export function usePlaybookEditor(args: {
  mode: DraftMode
  playbookId: string | null
  draft: PlaybookDraft
}): PlaybookEditor {
  const { mode, playbookId, draft } = args
  const queryClient = useQueryClient()
  const scope = useWorkspaceScope()
  const router = useRouter()

  const [errors, setErrors] = useState<EditorErrors>(NO_ERRORS)
  const [notice, setNotice] = useState<PublishNotice | null>(null)
  const [publishing, setPublishing] = useState(false)

  const [checked, setChecked] = useState<{ state: CheckState; of: object } | null>(null)
  const checkState: CheckState =
    checked === null || checked.of !== draft.state ? { status: 'idle' } : checked.state

  const dismissNotice = useCallback(() => setNotice(null), [])

  const check = useCallback(() => {
    const issues = validateEditorState(draft.state, mode)
    const blocking = issues.filter((issue) => issue.field !== 'title')
    if (blocking.length > 0) {
      setErrors(fromMirror(blocking))
      return
    }
    const osTarget = draft.state.osTarget
    if (osTarget === null) return

    const server =
      playbookId === null
        ? undefined
        : queryClient.getQueryData<PlaybookResponse>(queryKeys.playbook(playbookId))
    const { steps } = toNewVersionRequest({ osTarget, steps: draft.state.steps })
    const body: ValidateRequest = {
      os_target: osTarget,
      steps,
      ...(server === undefined ? {} : { context: server.default_context }),
    }

    const of = draft.state
    const settle = (state: CheckState): void => setChecked({ state, of })

    setErrors(NO_ERRORS)
    settle({ status: 'checking' })
    void postValidate(body).then(
      (result) => {
        if (result.ok && result.script !== null) {
          settle({ status: 'passed', script: result.script, variables: result.required_variables })
          return
        }
        settle({ status: 'failed', findings: result.findings.map(readGateFinding) })
        setErrors(fromErrorView({ kind: 'steps', issues: gateStepIssues(result.findings) }))
      },
      (cause: unknown) => {
        const error = ApiError.is(cause) ? cause : normalizeThrown(cause)
        if (error.status === 422) {
          setChecked(null)
          setErrors(fromErrorView(toPlaybookErrorView(error, 'publish')))
          return
        }
        settle({ status: 'error', error })
      },
    )
  }, [draft, mode, playbookId, queryClient])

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
          const request = body as NewPlaybookRequest
          const created = await postPlaybook(
            scope === null ? request : { ...request, workspace_id: scope },
          )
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
  }, [draft, mode, playbookId, publishing, queryClient, router, scope])

  return {
    errors,
    notice,
    publishing,
    checkState,
    publish,
    check,
    dismissNotice,
  }
}
