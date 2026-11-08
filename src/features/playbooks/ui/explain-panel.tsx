'use client'

import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { Button } from '@/shared/ui/button'
import { Flash } from '@/shared/ui/flash'
import { IconSparkles } from '@/shared/ui/icon'
import { Panel } from '@/shared/ui/panel'
import { generationFailure } from '../model/generation-status'
import type { Explanation } from '../model/use-explanation'

export function ExplainPanel({ explanation }: { explanation: Explanation }): ReactNode {
  const t = useTranslations('playbooks.explain')

  if (!explanation.available && explanation.data === undefined) return null

  const { data, error, loading } = explanation

  if (data === undefined) {
    return (
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <Button
            size="small"
            leadingIcon={<IconSparkles />}
            loading={loading}
            onClick={explanation.request}
          >
            {loading ? t('working') : t('request')}
          </Button>
          <span className="text-body-small text-fg-muted">{t('cost')}</span>
        </div>
        {error === null || loading ? null : (
          <div aria-live="polite">
            <Flash tone="danger">{errorMessage(t, error.code, error.status, error.message)}</Flash>
          </div>
        )}
      </div>
    )
  }

  return (
    <Panel className="flex flex-col gap-3 p-5" aria-live="polite">
      <h3 className="m-0 inline-flex items-center gap-2 text-title-small">
        <span className="text-fg-accent">
          <IconSparkles />
        </span>
        {t('title')}
      </h3>
      {data.summary.length === 0 ? null : (
        <p className="m-0 text-body-medium text-fg-default">{data.summary}</p>
      )}
      {data.cautions.length === 0 ? null : (
        <Flash tone="warning">
          <div className="flex flex-col gap-1">
            <span className="text-weight-medium">{t('cautions')}</span>
            <ul className="m-0 flex list-disc flex-col gap-1 pl-5">
              {data.cautions.map((caution) => (
                <li key={caution}>{caution}</li>
              ))}
            </ul>
          </div>
        </Flash>
      )}
      <p className="m-0 text-body-small text-fg-subtle">{t('disclaimer')}</p>
    </Panel>
  )
}

function errorMessage(
  t: ReturnType<typeof useTranslations<'playbooks.explain'>>,
  code: string,
  status: number,
  message: string,
): string {
  if (code === 'explanation_refused') return t('refused', { reason: message })
  return t(generationFailure(code, status))
}
