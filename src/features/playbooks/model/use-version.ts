'use client'

import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useCallback, useState } from 'react'
import { routes } from '@/shared/config/routes'
import { useRouter } from '@/shared/i18n/navigation'
import type { ApiError } from '@/shared/lib/http/api-error'
import type { VersionResponse } from '../api/types'
import { type DraftEnvelope, readDraft, writeDraft } from './draft-storage'
import { asOsTarget } from './os-target'
import { playbookQueryOptions, versionQueryOptions } from './queries'
import { fromPayloadJson } from './step-serialise'

export type VersionView = {
  version: VersionResponse | undefined
  pending: boolean
  error: ApiError | null
  replacing: VersionResponse | null
  busy: boolean
  retry(): void
  useAsBase(): void
  confirmUseAsBase(): void
  cancelUseAsBase(): void
}

function envelopeFromVersion(version: VersionResponse, baseVersionNumber: number): DraftEnvelope {
  return {
    schema: 1,
    playbookId: version.playbook_id,
    baseVersionNumber,
    savedAt: Date.now(),
    title: null,
    osTarget: asOsTarget(version.os_target),
    steps: version.steps.map((step) => ({
      payload: fromPayloadJson(step.payload),
      context: Object.keys(step.context).length > 0 ? step.context : null,
      hashId: step.hash_id,
    })),
  }
}

export function useVersion(versionId: string): VersionView {
  const query = useQuery(versionQueryOptions(versionId))
  const queryClient = useQueryClient()
  const router = useRouter()

  const [replacing, setReplacing] = useState<VersionResponse | null>(null)
  const [busy, setBusy] = useState(false)

  const applyAsBase = useCallback(
    async (version: VersionResponse) => {
      const playbook = await queryClient.ensureQueryData(playbookQueryOptions(version.playbook_id))
      writeDraft(envelopeFromVersion(version, playbook.current_version.version_number), 'active')
      router.push(routes.playbookEdit(version.playbook_id))
    },
    [queryClient, router],
  )

  const useAsBase = useCallback(() => {
    const version = query.data
    if (version === undefined || busy) return

    if (readDraft(version.playbook_id, 'active') !== null) {
      setReplacing(version)
      return
    }
    setBusy(true)
    void applyAsBase(version).finally(() => setBusy(false))
  }, [applyAsBase, busy, query.data])

  const confirmUseAsBase = useCallback(() => {
    if (replacing === null) return
    const version = replacing
    setReplacing(null)
    setBusy(true)
    void applyAsBase(version).finally(() => setBusy(false))
  }, [applyAsBase, replacing])

  return {
    version: query.data,
    pending: query.isPending,
    error: query.error,
    replacing,
    busy,
    retry: () => void query.refetch(),
    useAsBase,
    confirmUseAsBase,
    cancelUseAsBase: () => setReplacing(null),
  }
}
