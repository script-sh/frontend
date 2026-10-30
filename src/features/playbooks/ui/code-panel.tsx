'use client'

import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { IconCheck, IconCopy, IconDownload } from '@/shared/ui/icon'
import { saveScript } from '../model/save-script'
import { useCopy } from '../model/use-copy'

export type CodePanelProps = {
  fileName: string
  content: string
  details?: ReactNode
}

export function CodePanel({ fileName, content, details }: CodePanelProps): ReactNode {
  const t = useTranslations('playbooks.delivery.script')
  const { copied, copy } = useCopy()
  const lines = content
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
          <span className="font-mono">{fileName}</span>
          <span>{t('lines', { count: lines.length })}</span>
          {details}
        </span>
        <span className="inline-flex gap-2">
          <button
            type="button"
            onClick={() => copy(content)}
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
            onClick={() => saveScript(fileName, content)}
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
