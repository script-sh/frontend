'use client'

import { useQuery } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { translateKey } from '@/shared/i18n/translate-key'
import { errorCopyKey } from '@/shared/lib/errors/error-copy'
import { Button } from '@/shared/ui/button'
import { Flash } from '@/shared/ui/flash'
import { IconShieldCheck } from '@/shared/ui/icon'
import { Skeleton } from '@/shared/ui/skeleton'
import { versionScriptQueryOptions } from '../model/queries'
import { scriptFileName } from '../model/save-script'
import { CodePanel } from './code-panel'

export type ScriptViewerProps = { versionId: string; title: string; versionNumber: number }

function formatBytes(bytes: number): string {
  return bytes < 1024 ? `${bytes} B` : `${(bytes / 1024).toFixed(1)} KB`
}

export function ScriptViewer({ versionId, title, versionNumber }: ScriptViewerProps): ReactNode {
  const t = useTranslations('playbooks.delivery.script')
  const root = useTranslations()
  const query = useQuery(versionScriptQueryOptions(versionId))

  if (query.error !== null) {
    if (query.error.status === 409) return <Flash tone="warning">{t('notCompiled')}</Flash>
    return (
      <Flash tone="danger">
        <div className="flex flex-col items-start gap-3">
          <span>{translateKey(root, errorCopyKey(query.error, 'generic'))}</span>
          <Button onClick={() => void query.refetch()}>{root('errors.tryAgain')}</Button>
        </div>
      </Flash>
    )
  }

  if (query.data === undefined) return <Skeleton height={320} radius="medium" />

  const script = query.data

  return (
    <CodePanel
      fileName={scriptFileName(title, versionNumber)}
      content={script.script}
      details={
        <>
          <span>{formatBytes(script.byte_size)}</span>
          <span className="inline-flex items-center gap-1" title={script.gate_version}>
            <span style={{ color: 'var(--terminal-promptColor)' }}>
              <IconShieldCheck />
            </span>
            {t('checked')}
          </span>
        </>
      }
    />
  )
}
