'use client'

import { useQueryClient } from '@tanstack/react-query'
import { useCallback, useState } from 'react'
import { routes } from '@/shared/config/routes'
import { useRouter } from '@/shared/i18n/navigation'
import { ApiError } from '@/shared/lib/http/api-error'
import { normalizeThrown } from '@/shared/lib/http/normalize-error'
import { queryKeys } from '@/shared/lib/query/query-keys'
import { postPlaybook } from '../api/create-playbook'
import { postVersion } from '../api/mint-version'
import type { NewPlaybookRequest, NewVersionRequest } from '../api/types'
import { exceedsBodyLimit } from './body-size'
import { type EditorErrors, fromErrorView, fromMirror, NO_ERRORS } from './editor-errors'
import { toPlaybookErrorView } from './playbook-error'
import { playbookQueryOptions } from './queries'
import { validateEditorState } from './schemas'
import { toNewPlaybookRequest, toNewVersionRequest } from './step-serialise'
import type { DraftMode, PlaybookDraft } from './use-playbook-draft'

export type PublishNotice =
  | { kind: 'published'; versionNumber: number }
  | { kind: 'unchanged' }
  | { kind: 'serverMoved' }

export type PlaybookEditor = {
  errors: EditorErrors
  notice: PublishNotice | null
  publishing: boolean
  publish(): void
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

  return {
    errors,
    notice,
    publishing,
    publish,
    dismissNotice,
  }
}
