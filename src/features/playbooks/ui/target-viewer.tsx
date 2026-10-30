'use client'

import { useQuery } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { translateKey } from '@/shared/i18n/translate-key'
import { errorCopyKey } from '@/shared/lib/errors/error-copy'
import { Button } from '@/shared/ui/button'
import { Flash } from '@/shared/ui/flash'
import { Skeleton } from '@/shared/ui/skeleton'
import type { CompileTargetValue } from '../api/types'
import { readGateFinding } from '../model/gate-findings'
import { targetQueryOptions } from '../model/queries'
import { CodePanel } from './code-panel'

export function TargetViewer({
  versionId,
  target,
}: {
  versionId: string
  target: Exclude<CompileTargetValue, 'bash'>
}): ReactNode {
  const t = useTranslations('playbooks.delivery.script.targets')
  const check = useTranslations('playbooks.check')
  const root = useTranslations()
  const query = useQuery(targetQueryOptions(versionId, target))

  if (query.error !== null) {
    return (
      <Flash tone="danger">
        <div className="flex flex-col items-start gap-3">
          <span>
            {query.error.status === 409
              ? t('notCompiled')
              : translateKey(root, errorCopyKey(query.error, 'generic'))}
          </span>
          {query.error.status === 409 ? null : (
            <Button onClick={() => void query.refetch()}>{root('errors.tryAgain')}</Button>
          )}
        </div>
      </Flash>
    )
  }

  if (query.data === undefined) return <Skeleton height={320} radius="medium" />

  const result = query.data
  if (result.content === null) {
    const findings = result.findings.map(readGateFinding)
    return (
      <Flash tone="warning">
        <div className="flex flex-col gap-2">
          <span className="text-weight-medium">{t(`${target}.unavailable`)}</span>
          <ul className="m-0 flex list-none flex-col gap-1 p-0">
            {findings.map((finding) => (
              <li key={`${finding.stepIndex}:${finding.code}:${finding.message}`}>
                <span className="text-weight-medium">
                  {finding.stepIndex === null
                    ? check('whole')
                    : check('step', { number: finding.stepIndex + 1 })}
                </span>
                <span className="ml-1">{finding.message}</span>
              </li>
            ))}
          </ul>
        </div>
      </Flash>
    )
  }

  return <CodePanel fileName={result.filename} content={result.content} />
}
