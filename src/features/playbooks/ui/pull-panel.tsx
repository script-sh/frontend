'use client'

import { useTranslations } from 'next-intl'
import { type ReactNode, useId, useState } from 'react'
import { cn } from '@/shared/lib/cn'
import { Button } from '@/shared/ui/button'
import { IconCheck, IconCopy } from '@/shared/ui/icon'
import { Panel, PanelHeader } from '@/shared/ui/panel'
import type { VisibilityValue } from '../api/types'
import { type PullTarget, pullCommand } from '../model/pull-url'
import { useCopy } from '../model/use-copy'

const ALPINE_PRECONDITION = 'apk add bash curl'

export type PullPanelProps = {
  playbookId: string
  versionId: string
  pullable: boolean
  revokedAt: string | null
  visibility: VisibilityValue
  latestLinkEnabled: boolean
  osTarget: string
}

function Notice({ title, body }: { title: string; body: string }): ReactNode {
  return (
    <div className="flex flex-col gap-1 px-4 py-3">
      <span className="text-body-medium">{title}</span>
      <span className="text-body-small text-fg-muted">{body}</span>
    </div>
  )
}

export function PullPanel({
  playbookId,
  versionId,
  pullable,
  revokedAt,
  visibility,
  latestLinkEnabled,
  osTarget,
}: PullPanelProps): ReactNode {
  const t = useTranslations('playbooks.delivery')
  const [kind, setKind] = useState<PullTarget['kind']>('pinned')
  const groupName = useId()
  const { copied, copy } = useCopy()

  if (revokedAt !== null) {
    return (
      <Panel as="div" className="overflow-hidden border border-border-default">
        <PanelHeader title={t('title')} />
        <Notice title={t('revoked.title')} body={t('revoked.body')} />
      </Panel>
    )
  }

  if (!pullable) {
    return (
      <Panel as="div" className="overflow-hidden border border-border-default">
        <PanelHeader title={t('title')} />
        <Notice title={t('unchecked.title')} body={t('unchecked.body')} />
      </Panel>
    )
  }

  const switchable = latestLinkEnabled && visibility === 'public'
  const target: PullTarget =
    kind === 'latest' && switchable ? { kind: 'latest', playbookId } : { kind: 'pinned', versionId }
  const command = pullCommand(target)

  return (
    <Panel as="div" className="overflow-hidden border border-border-default">
      <PanelHeader title={t('title')} />
      <div className="flex flex-col gap-3 px-4 py-3">
        {switchable ? (
          <div className="flex flex-col gap-2">
            <div
              role="radiogroup"
              aria-label={t('form.label')}
              className="inline-flex w-fit rounded-medium border border-border-default p-0.5"
            >
              {(['pinned', 'latest'] as const).map((option) => (
                <label
                  key={option}
                  className={cn(
                    'cursor-pointer rounded-small px-3 py-1 text-body-small',
                    'has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2',
                    'has-[:focus-visible]:outline-[var(--focus-outlineColor)]',
                    kind === option ? 'bg-neutral-muted text-fg-default' : 'text-fg-muted',
                  )}
                >
                  <input
                    type="radio"
                    name={groupName}
                    value={option}
                    checked={kind === option}
                    onChange={() => setKind(option)}
                    className="sr-only"
                  />
                  {t(`form.${option}`)}
                </label>
              ))}
            </div>
            <p className="m-0 text-body-small text-fg-muted">{t(`form.${kind}Hint`)}</p>
          </div>
        ) : null}
        {osTarget === 'alpine' ? (
          <div className="flex flex-col gap-1">
            <p className="m-0 text-body-small text-fg-muted">{t('alpine.precondition')}</p>
            <code className="w-fit rounded-medium border border-border-default bg-default px-3 py-2 text-body-small">
              {ALPINE_PRECONDITION}
            </code>
          </div>
        ) : null}
        <div className="flex items-center gap-2">
          <code className="min-w-0 flex-1 overflow-x-auto rounded-medium border border-border-default bg-default px-3 py-2 text-body-small">
            {command}
          </code>
          <Button
            variant="default"
            onClick={() => copy(command)}
            aria-label={t('copy')}
            className="shrink-0"
          >
            {copied ? <IconCheck /> : <IconCopy />}
            {copied ? t('copied') : t('copy')}
          </Button>
        </div>
        {visibility === 'private' ? (
          <p className="m-0 text-body-small text-fg-attention">{t('private')}</p>
        ) : null}
      </div>
    </Panel>
  )
}
