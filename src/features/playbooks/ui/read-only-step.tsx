'use client'

import { useTranslations } from 'next-intl'
import { type ReactNode, useId, useState } from 'react'
import { cn } from '@/shared/lib/cn'
import { Badge } from '@/shared/ui/badge'
import { VisuallyHidden } from '@/shared/ui/visually-hidden'
import type { StepResponse } from '../api/types'
import { describeStep, truncateSummary } from '../model/describe-step'

const HASH_PREFIX_LENGTH = 12

function Entry({
  label,
  value,
  monospace = false,
}: {
  label: string
  value: ReactNode
  monospace?: boolean
}): ReactNode {
  return (
    <div className="grid gap-0.5 sm:grid-cols-[160px_1fr] sm:gap-4">
      <dt className="text-body-small text-fg-muted">{label}</dt>
      <dd className={cn('m-0 break-words text-body-medium', monospace && 'font-mono')}>{value}</dd>
    </div>
  )
}

function PayloadEntries({ payload }: { payload: StepResponse['payload'] }): ReactNode {
  const t = useTranslations('playbooks.fields')

  switch (payload.module) {
    case 'package':
      return (
        <>
          <Entry label={t('name')} value={payload.name} />
          <Entry label={t('state')} value={payload.state} />
        </>
      )
    case 'directory':
      return (
        <>
          <Entry label={t('path')} value={payload.path} monospace />
          <Entry label={t('state')} value={payload.state} />
          {payload.mode === undefined ? null : <Entry label={t('mode')} value={payload.mode} />}
          {payload.owner === undefined ? null : <Entry label={t('owner')} value={payload.owner} />}
        </>
      )
    case 'command':
      return (
        <Entry
          label={t('program')}
          monospace
          value={payload.argv.map((argument) => (argument === '' ? '""' : argument)).join(' ')}
        />
      )
    case 'raw_shell':
      return (
        <Entry
          label={t('script')}
          value={
            <pre className="m-0 overflow-x-auto whitespace-pre font-mono">{payload.script}</pre>
          }
        />
      )
  }
}

export type ReadOnlyStepProps = {
  step: StepResponse
  disclosure: 'expanded' | 'collapsible'
}

export function ReadOnlyStep({ step, disclosure }: ReadOnlyStepProps): ReactNode {
  const t = useTranslations('playbooks')
  const context = Object.entries(step.context)
  const [expanded, setExpanded] = useState(false)
  const bodyId = useId()
  const open = disclosure === 'expanded' || expanded

  const heading = (
    <>
      <span className="text-body-small text-fg-muted tabular-nums">{step.index + 1}</span>
      <Badge tone="neutral">{t(`modules.${step.payload.module}`)}</Badge>
    </>
  )

  return (
    <li className="rounded-medium border border-border-default">
      <div className="flex items-center gap-2 border-border-muted border-b px-4 py-2">
        {disclosure === 'collapsible' ? (
          <button
            type="button"
            aria-expanded={expanded}
            aria-controls={bodyId}
            onClick={() => setExpanded((previous) => !previous)}
            className="-mx-2 -my-1 flex min-w-0 items-center gap-2 rounded-medium px-2 py-1 text-left hover:bg-hover"
          >
            {heading}
            <span className="min-w-0 truncate text-body-medium text-fg-muted">
              {truncateSummary(describeStep(step))}
            </span>
          </button>
        ) : (
          heading
        )}
        <span className="ml-auto font-mono text-body-small text-fg-subtle" title={step.hash_id}>
          <VisuallyHidden>{t('versions.hashId')}</VisuallyHidden>
          {step.hash_id.slice(0, HASH_PREFIX_LENGTH)}
        </span>
      </div>
      {open ? (
        <dl id={bodyId} className="m-0 flex flex-col gap-3 px-4 py-3">
          <PayloadEntries payload={step.payload} />
          {context.length === 0 ? null : (
            <Entry
              label={t('versions.context')}
              monospace
              value={context.map(([key, value]) => `${key}=${JSON.stringify(value)}`).join('  ')}
            />
          )}
        </dl>
      ) : null}
    </li>
  )
}
