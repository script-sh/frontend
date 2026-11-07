'use client'

import { useTranslations } from 'next-intl'
import { type ReactNode, useState } from 'react'
import { env } from '@/shared/config/env'
import { Button } from '@/shared/ui/button'
import { IconCheck, IconCopy } from '@/shared/ui/icon'
import { connectSnippets } from '../model/connect-snippets'

function CopyBlock({ label, text }: { label: string; text: string }): ReactNode {
  const t = useTranslations('operators.key')
  const [copied, setCopied] = useState(false)
  const copy = (): void => {
    const clipboard: Clipboard | undefined = navigator.clipboard
    if (clipboard === undefined) return
    void clipboard.writeText(text).then(() => setCopied(true))
  }

  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-body-small text-fg-muted">{label}</span>
      <div
        className="flex items-start gap-3 rounded-medium border py-2 pr-2 pl-3 font-mono text-[13px]"
        style={{
          backgroundColor: 'var(--terminal-bgColor)',
          borderColor: 'var(--terminal-borderColor)',
          color: 'var(--terminal-fgColor)',
        }}
      >
        <pre className="m-0 min-w-0 flex-1 overflow-x-auto whitespace-pre">{text}</pre>
        <Button size="small" onClick={copy} leadingIcon={copied ? <IconCheck /> : <IconCopy />}>
          {copied ? t('copied') : t('copy')}
        </Button>
      </div>
    </div>
  )
}

export function KeyPanel({
  name,
  secret,
  onDone,
}: {
  name: string
  secret: string
  onDone(): void
}): ReactNode {
  const t = useTranslations('operators.key')
  const snippets = connectSnippets(secret, env.mcpUrl)

  return (
    <div
      aria-live="polite"
      className="flex flex-col gap-4 rounded-large border border-[var(--borderColor-success-muted)] bg-success-muted p-4"
    >
      <div className="flex flex-col gap-1">
        <span className="text-body-medium text-weight-medium">{t('title', { name })}</span>
        <span className="text-body-small text-fg-muted">{t('once')}</span>
      </div>
      <CopyBlock label={t('keyLabel')} text={secret} />
      <div className="flex flex-col gap-3">
        <span className="text-body-medium text-weight-medium">{t('connect')}</span>
        {snippets.known ? null : (
          <span className="text-body-small text-fg-muted">{t('askAddress')}</span>
        )}
        <CopyBlock label={t('claudeCode')} text={snippets.claudeCode} />
        <CopyBlock label={t('desktop')} text={snippets.desktop} />
      </div>
      <div>
        <Button size="small" onClick={onDone}>
          {t('done')}
        </Button>
      </div>
    </div>
  )
}
