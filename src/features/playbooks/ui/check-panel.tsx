'use client'

import { useTranslations } from 'next-intl'
import { type ReactNode, useState } from 'react'
import { translateKey } from '@/shared/i18n/translate-key'
import { errorCopyKey } from '@/shared/lib/errors/error-copy'
import { Button } from '@/shared/ui/button'
import { CopyCorner } from '@/shared/ui/copy-block'
import { Flash } from '@/shared/ui/flash'
import type { CheckState } from '../model/use-playbook-editor'

export function CheckPanel({ state }: { state: CheckState }): ReactNode {
  const t = useTranslations('playbooks.check')
  const root = useTranslations()
  const copy = useTranslations('common.copy')
  const [scriptOpen, setScriptOpen] = useState(false)

  if (state.status === 'idle' || state.status === 'checking') return null

  if (state.status === 'error') {
    return (
      <Flash tone="danger">
        {state.error.status === 503
          ? t('unavailable')
          : translateKey(root, errorCopyKey(state.error, 'generic'))}
      </Flash>
    )
  }

  if (state.status === 'failed') {
    return (
      <div aria-live="polite">
        <Flash tone="danger">
          <div className="flex flex-col gap-2">
            <span className="text-weight-medium">
              {t('failed', { count: state.findings.length })}
            </span>
            <ul className="m-0 flex list-none flex-col gap-1 p-0">
              {state.findings.map((finding) => (
                <li
                  key={`${finding.stepIndex}:${finding.field}:${finding.code}:${finding.message}`}
                >
                  <span className="text-weight-medium">
                    {finding.stepIndex === null
                      ? t('whole')
                      : t('step', { number: finding.stepIndex + 1 })}
                  </span>
                  {finding.field === null ? null : (
                    <code className="ml-1 font-mono text-body-small">{finding.field}</code>
                  )}
                  <span className="ml-1">{finding.message}</span>
                </li>
              ))}
            </ul>
          </div>
        </Flash>
      </div>
    )
  }

  return (
    <div aria-live="polite" className="flex flex-col gap-3">
      <Flash tone="success">
        <div className="flex flex-col items-start gap-2">
          <span>{t('passed')}</span>
          {state.variables.length === 0 ? null : (
            <span className="font-mono text-body-small">
              {t('variables', { names: state.variables.join(', ') })}
            </span>
          )}
          <Button size="small" onClick={() => setScriptOpen((open) => !open)}>
            {scriptOpen ? t('hideScript') : t('showScript')}
          </Button>
        </div>
      </Flash>
      {scriptOpen ? (
        <CopyCorner value={state.script} label={copy('script')} tone="terminal">
          <pre
            className="m-0 max-h-[60vh] overflow-auto rounded-large border py-4 pr-12 pl-4 font-mono text-[13px] leading-relaxed"
            style={{
              backgroundColor: 'var(--terminal-bgColor)',
              borderColor: 'var(--terminal-borderColor)',
              color: 'var(--terminal-fgColor)',
            }}
          >
            {state.script}
          </pre>
        </CopyCorner>
      ) : null}
    </div>
  )
}
