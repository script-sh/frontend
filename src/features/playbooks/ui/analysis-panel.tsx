'use client'

import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { Badge, type BadgeProps } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { IconShieldCheck } from '@/shared/ui/icon'
import { Panel, useEmbedded } from '@/shared/ui/panel'
import { Spinner } from '@/shared/ui/spinner'
import type { SeverityValue } from '../api/types'
import { useAnalysis } from '../model/use-analysis'

export const VERDICT_TONES: Record<SeverityValue, NonNullable<BadgeProps['tone']>> = {
  info: 'success',
  low: 'neutral',
  medium: 'attention',
  high: 'danger',
  critical: 'danger',
}

export function AnalysisPanel({ versionId }: { versionId: string }): ReactNode {
  const t = useTranslations('playbooks.analysis')
  const check = useTranslations('playbooks.check')
  const { query, retry } = useAnalysis(versionId)
  const analysis = query.data
  const embedded = useEmbedded()

  if (analysis === undefined || analysis.status === 'unavailable') return null

  const header = embedded ? null : (
    <h3 className="m-0 inline-flex items-center gap-2 text-title-small">
      <span className="text-fg-accent">
        <IconShieldCheck />
      </span>
      {t('title')}
    </h3>
  )

  if (analysis.status !== 'completed') {
    const retryable = analysis.status !== 'pending'
    return (
      <Panel className="flex flex-wrap items-center gap-3 p-5" aria-live="polite">
        {header}
        <span className="inline-flex items-center gap-2 text-body-small text-fg-muted">
          {analysis.status === 'pending' ? <Spinner /> : null}
          {t(`status.${analysis.status}`)}
        </span>
        {retryable ? (
          <Button size="small" loading={retry.isPending} onClick={() => retry.mutate()}>
            {analysis.status === 'none' ? t('start') : t('retry')}
          </Button>
        ) : null}
      </Panel>
    )
  }

  const verdict = analysis.verdict ?? 'info'

  return (
    <Panel className="flex flex-col gap-3 p-5" aria-live="polite">
      <div className="flex flex-wrap items-center gap-3">
        {header}
        <Badge tone={VERDICT_TONES[verdict]}>{t(`verdict.${verdict}`)}</Badge>
        {analysis.risk_score === null ? null : (
          <span className="text-body-small text-fg-muted">
            {t('score', { score: analysis.risk_score })}
          </span>
        )}
      </div>
      {analysis.summary ? (
        <p className="m-0 text-body-medium text-fg-default">{analysis.summary}</p>
      ) : null}
      {analysis.findings.length === 0 ? null : (
        <ul className="m-0 flex list-none flex-col gap-2 p-0">
          {analysis.findings.map((finding) => (
            <li
              key={`${finding.step_index}:${finding.category}:${finding.message}`}
              className="flex items-baseline gap-2"
            >
              <Badge tone={VERDICT_TONES[finding.severity]}>
                {t(`severity.${finding.severity}`)}
              </Badge>
              <span className="shrink-0 text-body-small text-weight-medium">
                {finding.step_index === null
                  ? check('whole')
                  : check('step', { number: finding.step_index + 1 })}
              </span>
              <span className="min-w-0 flex-1 text-body-small">{finding.message}</span>
            </li>
          ))}
        </ul>
      )}
      <p className="m-0 text-body-small text-fg-subtle">
        {t('disclaimer', { analyzer: modelName(analysis.analyzer) })}
      </p>
    </Panel>
  )
}

function modelName(analyzer: string | null): string {
  if (analyzer === null) return '—'
  return analyzer.slice(analyzer.indexOf(':') + 1)
}
