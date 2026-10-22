'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { routes } from '@/shared/config/routes'
import { useRouter } from '@/shared/i18n/navigation'
import { ApiError } from '@/shared/lib/http/api-error'
import { normalizeThrown } from '@/shared/lib/http/normalize-error'
import { queryKeys } from '@/shared/lib/query/query-keys'
import { postPlaybookDelete } from '../api/delete-playbook'
import { patchPlaybook } from '../api/rename-playbook'
import { clearDraft } from './draft-storage'
import { type EditorErrors, type FieldMessage, fromErrorView } from './editor-errors'
import { toPlaybookErrorView } from './playbook-error'
import { playbookQueryOptions } from './queries'

export type PlaybookSettingsView = {
  title: string
  pending: boolean
  error: ApiError | null
  renaming: boolean
  renameError: FieldMessage | null
  deleting: boolean
  deleteError: FieldMessage | null
  rename(title: string): void
  remove(confirmTitle: string): void
  retry(): void
}

function firstMessage(errors: EditorErrors, field: 'title' | 'confirm_title'): FieldMessage | null {
  const named = errors.fields[field]
  if (named !== undefined) return named
  return errors.formKey === null ? null : { messageKey: errors.formKey, message: null }
}

export function usePlaybookSettings(playbookId: string): PlaybookSettingsView {
  const queryClient = useQueryClient()
  const router = useRouter()

  const renameMutation = useMutation({
    mutationFn: (title: string) => patchPlaybook(playbookId, { title }),
    onSuccess: (renamed) => {
      queryClient.setQueryData(queryKeys.playbook(playbookId), (previous) =>
        previous === undefined
          ? previous
          : { ...previous, title: renamed.title, updated_at: renamed.updated_at },
      )
      void queryClient.invalidateQueries({ queryKey: queryKeys.playbook(playbookId) })
      void queryClient.invalidateQueries({ queryKey: ['playbooks'] })
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (confirmTitle: string) =>
      postPlaybookDelete(playbookId, { confirm_title: confirmTitle }),
    onSuccess: () => {
      queryClient.removeQueries({ queryKey: queryKeys.playbook(playbookId) })
      queryClient.removeQueries({ queryKey: ['playbook-versions', playbookId] })
      void queryClient.invalidateQueries({ queryKey: ['playbooks'] })
      clearDraft(playbookId, 'active')
      clearDraft(playbookId, 'deferred')
      router.replace(routes.home())
    },
  })

  const query = useQuery({
    ...playbookQueryOptions(playbookId),
    enabled: !deleteMutation.isSuccess,
  })

  const viewOf = (cause: unknown): EditorErrors =>
    fromErrorView(
      toPlaybookErrorView(ApiError.is(cause) ? cause : normalizeThrown(cause), 'mutation'),
    )

  return {
    title: query.data?.title ?? '',
    pending: query.data === undefined && query.error === null,
    error: query.data === undefined ? query.error : null,
    renaming: renameMutation.isPending,
    renameError:
      renameMutation.error === null ? null : firstMessage(viewOf(renameMutation.error), 'title'),
    deleting: deleteMutation.isPending,
    deleteError:
      deleteMutation.error === null
        ? null
        : firstMessage(viewOf(deleteMutation.error), 'confirm_title'),
    rename: (title: string) => renameMutation.mutate(title),
    remove: (confirmTitle: string) => deleteMutation.mutate(confirmTitle),
    retry: () => void query.refetch(),
  }
}
