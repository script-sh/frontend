'use client'

import { useQuery } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { translateKey } from '@/shared/i18n/translate-key'
import { errorCopyKey } from '@/shared/lib/errors/error-copy'
import { Button } from '@/shared/ui/button'
import { Flash } from '@/shared/ui/flash'
import { IconCheck, IconCopy, IconDownload, IconShieldCheck } from '@/shared/ui/icon'
import { Skeleton } from '@/shared/ui/skeleton'
import { versionScriptQueryOptions } from '../model/queries'
import { saveScript, scriptFileName } from '../model/save-script'
import { useCopy } from '../model/use-copy'

export type ScriptViewerProps = { versionId: string; title: string; versionNumber: number }

function formatBytes(bytes: number): string {
  return bytes < 1024 ? `${bytes} B` : `${(bytes / 1024).toFixed(1)} KB`
}

export function ScriptViewer({ versionId, title, versionNumber }: ScriptViewerProps): ReactNode {
  const t = useTranslations('playbooks.delivery.script')
  const root = useTranslations()
  const query = useQuery(versionScriptQueryOptions(versionId))
  const { copied, copy } = useCopy()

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
  const lines = script.script
    .replace(/\n$/, '')
    .split('\n')
    .map((text, index) => ({ number: index + 1, text }))

  return (
    <div
      className="overflow-hidden rounded-large border"
      style={{
        backgroundColor: 'var(--terminal-bgColor)',
        borderColor: 'var(--terminal-borderColor)',
        color: 'var(--terminal-fgColor)',
      }}
    >
      <div
        className="flex flex-wrap items-center justify-between gap-3 border-b px-4 py-2.5 text-body-small"
        style={{ borderColor: 'var(--terminal-borderColor)' }}
      >
        <span
          className="inline-flex flex-wrap items-center gap-x-3 gap-y-1"
          style={{ color: 'var(--terminal-mutedColor)' }}
        >
          <span className="font-mono">{scriptFileName(title, versionNumber)}</span>
          <span>{t('lines', { count: lines.length })}</span>
          <span>{formatBytes(script.byte_size)}</span>
          <span className="inline-flex items-center gap-1" title={script.gate_version}>
            <span style={{ color: 'var(--terminal-promptColor)' }}>
              <IconShieldCheck />
            </span>
            {t('checked')}
          </span>
        </span>
        <span className="inline-flex gap-2">
          <button
            type="button"
            onClick={() => copy(script.script)}
            className="inline-flex items-center gap-1.5 rounded-medium px-2.5 py-1 font-sans text-body-small text-weight-medium"
            style={{
              color: copied ? 'var(--terminal-promptColor)' : 'var(--terminal-fgColor)',
              backgroundColor: 'var(--terminal-borderColor)',
            }}
          >
            {copied ? <IconCheck /> : <IconCopy />}
            {copied ? t('copied') : t('copy')}
          </button>
          <button
            type="button"
            onClick={() => saveScript(scriptFileName(title, versionNumber), script.script)}
            className="inline-flex items-center gap-1.5 rounded-medium px-2.5 py-1 font-sans text-body-small text-weight-medium"
            style={{
              color: 'var(--terminal-fgColor)',
              backgroundColor: 'var(--terminal-borderColor)',
            }}
          >
            <IconDownload />
            {t('download')}
          </button>
        </span>
      </div>
      <pre className="m-0 max-h-[70vh] overflow-auto py-3 font-mono text-[13px] leading-relaxed">
        <code className="grid grid-cols-[auto_minmax(0,1fr)]">
          {lines.map((line) => (
            <span key={line.number} className="contents">
              <span
                aria-hidden="true"
                className="select-none pr-4 pl-4 text-right"
                style={{ color: 'var(--terminal-mutedColor)' }}
              >
                {line.number}
              </span>
              <span className="whitespace-pre pr-4">{line.text.length > 0 ? line.text : ' '}</span>
            </span>
          ))}
        </code>
      </pre>
    </div>
  )
}
