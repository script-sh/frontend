'use client'

import { useTranslations } from 'next-intl'
import { type ReactNode, useId, useState } from 'react'
import { routes } from '@/shared/config/routes'
import { cn } from '@/shared/lib/cn'
import { IconAlert, IconCheck, IconCopy, IconLock, IconTerminal } from '@/shared/ui/icon'
import { Link } from '@/shared/ui/link'
import { Panel, PanelHeader } from '@/shared/ui/panel'
import type { VisibilityValue } from '../api/types'
import { type PullTarget, pullCommand, pullCommandWithToken } from '../model/pull-url'
import { useCopy } from '../model/use-copy'
import { useReportRuns } from '../model/use-report-runs'

const ALPINE_PRECONDITION = 'apk add bash curl'

export type PullPanelProps = {
  playbookId: string
  versionId: string
  pullable: boolean
  revokedAt: string | null
  visibility: VisibilityValue
  latestLinkEnabled: boolean
  osTarget: string
  requiredVariables: readonly string[]
}

function Notice({
  title,
  body,
  tone,
}: {
  title: string
  body: string
  tone: 'attention' | 'danger'
}): ReactNode {
  return (
    <div className="flex gap-3 px-5 py-4">
      <span
        className={cn(
          'mt-0.5 inline-flex',
          tone === 'danger' ? 'text-fg-danger' : 'text-fg-attention',
        )}
      >
        <IconAlert />
      </span>
      <div className="flex flex-col gap-1">
        <span className="text-body-medium text-weight-medium">{title}</span>
        <span className="text-body-small text-fg-muted">{body}</span>
      </div>
    </div>
  )
}

function Terminal({ children }: { children: ReactNode }): ReactNode {
  return (
    <div
      className="rounded-large border font-mono text-[13px] leading-relaxed"
      style={{
        backgroundColor: 'var(--terminal-bgColor)',
        borderColor: 'var(--terminal-borderColor)',
        color: 'var(--terminal-fgColor)',
      }}
    >
      {children}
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
  requiredVariables,
}: PullPanelProps): ReactNode {
  const t = useTranslations('playbooks.delivery')
  const [kind, setKind] = useState<PullTarget['kind']>('pinned')
  const groupName = useId()
  const { copied, copy } = useCopy()
  const [report, setReport] = useReportRuns()
  const reportId = useId()

  if (revokedAt !== null) {
    return (
      <Panel as="div" className="overflow-hidden">
        <PanelHeader title={t('title')} />
        <Notice title={t('revoked.title')} body={t('revoked.body')} tone="danger" />
      </Panel>
    )
  }

  if (!pullable) {
    return (
      <Panel as="div" className="overflow-hidden">
        <PanelHeader title={t('title')} />
        <Notice title={t('unchecked.title')} body={t('unchecked.body')} tone="attention" />
      </Panel>
    )
  }

  const switchable = latestLinkEnabled && visibility === 'public'
  const target: PullTarget =
    kind === 'latest' && switchable ? { kind: 'latest', playbookId } : { kind: 'pinned', versionId }
  const command = pullCommand(target, { report })

  return (
    <Panel as="div" className="overflow-hidden">
      <div className="flex flex-col gap-4 px-5 py-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="m-0 inline-flex items-center gap-2 text-title-small">
            <span className="text-fg-accent">
              <IconTerminal />
            </span>
            {t('title')}
          </h2>
          {switchable ? (
            <div
              role="radiogroup"
              aria-label={t('form.label')}
              className="inline-flex w-fit rounded-medium border border-border-default bg-muted p-0.5"
            >
              {(['pinned', 'latest'] as const).map((option) => (
                <label
                  key={option}
                  className={cn(
                    'cursor-pointer rounded-small px-3 py-1 text-body-small text-weight-medium transition-colors duration-[var(--duration-fast)]',
                    'has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2',
                    'has-[:focus-visible]:outline-[var(--focus-outlineColor)]',
                    kind === option
                      ? 'bg-default text-fg-default shadow-[var(--shadow-resting-small)]'
                      : 'text-fg-muted hover:text-fg-default',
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
          ) : null}
        </div>
        {switchable ? (
          <p className="-mt-1 m-0 text-body-small text-fg-muted">{t(`form.${kind}Hint`)}</p>
        ) : null}
        {osTarget === 'alpine' ? (
          <div className="flex flex-col gap-2">
            <p className="m-0 text-body-small text-fg-muted">{t('alpine.precondition')}</p>
            <Terminal>
              <div className="flex gap-3 px-4 py-3">
                <span aria-hidden="true" style={{ color: 'var(--terminal-mutedColor)' }}>
                  $
                </span>
                <code>{ALPINE_PRECONDITION}</code>
              </div>
            </Terminal>
          </div>
        ) : null}
        {requiredVariables.length === 0 ? null : (
          <div className="flex flex-col gap-2">
            <p className="m-0 text-body-small text-fg-muted">
              <span className="text-weight-medium text-fg-default">{t('variables.title')}</span>
              {' · '}
              {t('variables.body')}
            </p>
            <Terminal>
              <ul className="m-0 flex list-none flex-col gap-1 px-4 py-3">
                {requiredVariables.map((name) => (
                  <li key={name} className="flex gap-3">
                    <span aria-hidden="true" style={{ color: 'var(--terminal-mutedColor)' }}>
                      $
                    </span>
                    <code>
                      export {name}=<span style={{ color: 'var(--terminal-mutedColor)' }}>…</span>
                    </code>
                  </li>
                ))}
              </ul>
            </Terminal>
          </div>
        )}
        <Terminal>
          <div className="flex items-center gap-3 py-2 pr-2 pl-4">
            <span aria-hidden="true" style={{ color: 'var(--terminal-promptColor)' }}>
              $
            </span>
            <code className="min-w-0 flex-1 overflow-x-auto whitespace-nowrap py-1">{command}</code>
            <button
              type="button"
              onClick={() => copy(command)}
              aria-label={t('copy')}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-medium px-2.5 py-1.5 font-sans text-body-small text-weight-medium transition-colors duration-[var(--duration-fast)]"
              style={{
                color: copied ? 'var(--terminal-promptColor)' : 'var(--terminal-fgColor)',
                backgroundColor: 'var(--terminal-borderColor)',
              }}
            >
              {copied ? <IconCheck /> : <IconCopy />}
              {copied ? t('copied') : t('copy')}
            </button>
          </div>
        </Terminal>
        <div className="flex items-start gap-2.5">
          <input
            id={reportId}
            type="checkbox"
            checked={report}
            onChange={(event) => setReport(event.target.checked)}
            aria-describedby={`${reportId}-hint`}
            className="mt-1 size-4 shrink-0 accent-[var(--fgColor-accent)]"
          />
          <div className="flex flex-col gap-0.5">
            <label htmlFor={reportId} className="text-body-small text-weight-medium">
              {t('report.label')}
            </label>
            <span id={`${reportId}-hint`} className="text-body-small text-fg-muted">
              {t('report.hint')}
            </span>
          </div>
        </div>
        {visibility === 'private' ? (
          <div className="flex flex-col gap-2">
            <p className="m-0 inline-flex items-start gap-2 text-body-small text-fg-attention">
              <span className="mt-0.5 inline-flex">
                <IconLock />
              </span>
              {t('privateToken')}
            </p>
            <Terminal>
              <div className="flex gap-3 px-4 py-3">
                <span aria-hidden="true" style={{ color: 'var(--terminal-mutedColor)' }}>
                  $
                </span>
                <code className="min-w-0 overflow-x-auto whitespace-nowrap">
                  {pullCommandWithToken(target, { report })}
                </code>
              </div>
            </Terminal>
            <p className="m-0 text-body-small text-fg-muted">
              <Link href={routes.settings()}>{t('tokenHint')}</Link>
            </p>
          </div>
        ) : null}
        <p className="m-0 text-body-small text-fg-subtle">{t('runReport')}</p>
      </div>
    </Panel>
  )
}
