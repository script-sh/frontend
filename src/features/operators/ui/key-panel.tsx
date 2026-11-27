'use client'

import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { env } from '@/shared/config/env'
import { Button } from '@/shared/ui/button'
import { CopyBlock } from '@/shared/ui/copy-block'
import { connectSnippets } from '../model/connect-snippets'

function LabelledBlock({
  label,
  text,
  copyLabel,
  layout,
}: {
  label: string
  text: string
  copyLabel: string
  layout: 'wrap' | 'scroll'
}): ReactNode {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-body-small text-fg-muted">{label}</span>
      <CopyBlock value={text} label={copyLabel} layout={layout} />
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
  const copy = useTranslations('common.copy')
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
      <LabelledBlock label={t('keyLabel')} text={secret} copyLabel={copy('key')} layout="wrap" />
      <div className="flex flex-col gap-3">
        <span className="text-body-medium text-weight-medium">{t('connect')}</span>
        {snippets.known ? null : (
          <span className="text-body-small text-fg-muted">{t('askAddress')}</span>
        )}
        <LabelledBlock
          label={t('claudeCode')}
          text={snippets.claudeCode}
          copyLabel={copy('claudeCode')}
          layout="scroll"
        />
        <LabelledBlock
          label={t('desktop')}
          text={snippets.desktop}
          copyLabel={copy('desktop')}
          layout="scroll"
        />
      </div>
      <div>
        <Button size="small" onClick={onDone}>
          {t('done')}
        </Button>
      </div>
    </div>
  )
}
