'use client'

import { useTranslations } from 'next-intl'
import { type FormEvent, type ReactNode, useState } from 'react'
import { translateKey } from '@/shared/i18n/translate-key'
import { cn } from '@/shared/lib/cn'
import { errorCopyKey } from '@/shared/lib/errors/error-copy'
import type { ApiError } from '@/shared/lib/http/api-error'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { CopyButton } from '@/shared/ui/copy-button'
import { Field } from '@/shared/ui/field'
import { Flash } from '@/shared/ui/flash'
import { IconTrash } from '@/shared/ui/icon'
import { Input } from '@/shared/ui/input'
import { Select } from '@/shared/ui/select'
import { Skeleton } from '@/shared/ui/skeleton'
import type { IpRuleMode, VisibilityValue } from '../api/types'
import { refusedToEveryone, ruleEffect } from '../model/ip-rule-effect'
import { useIpRules } from '../model/use-ip-rules'

const EFFECT_TONE = { blocks: 'attention', opens: 'success', inactive: 'neutral' } as const

export type IpRulesSectionProps = { playbookId: string; visibility: VisibilityValue }

export function IpRulesSection({ playbookId, visibility }: IpRulesSectionProps): ReactNode {
  const t = useTranslations('playbooks.settings.access.ipRules')
  const copy = useTranslations('common.copy')
  const root = useTranslations()
  const view = useIpRules(playbookId)
  const [mode, setMode] = useState<IpRuleMode>(visibility === 'private' ? 'allow' : 'deny')
  const [cidr, setCidr] = useState('')

  const messageOf = (error: ApiError | null): string | undefined => {
    if (error === null) return undefined
    if (error.code === 'invalid_cidr') return error.message
    if (error.code === 'ip_rule_exists') return t('exists')
    if (error.code === 'ip_rule_limit') return t('limit')
    return translateKey(root, errorCopyKey(error, 'generic'))
  }

  const submit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault()
    const value = cidr.trim()
    if (value === '') return
    view.add({ mode, cidr: value }, () => setCidr(''))
  }

  const rules = view.rules
  const hasInactive = rules?.some((rule) => ruleEffect(rule, visibility) === 'inactive') ?? false

  return (
    <section className="flex flex-col gap-4 rounded-large border border-border-default bg-default p-5 shadow-[var(--shadow-resting-medium)] sm:p-6">
      <div className="flex flex-col gap-1">
        <h2 className="m-0 text-title-small">{t('section')}</h2>
        <p className="m-0 text-body-small text-fg-muted">{t('intro')}</p>
      </div>

      {view.loadError !== null ? (
        <Flash tone="danger">
          <div className="flex flex-col items-start gap-3">
            <span>{messageOf(view.loadError)}</span>
            <Button onClick={view.retry}>{root('errors.tryAgain')}</Button>
          </div>
        </Flash>
      ) : rules === undefined ? (
        <Skeleton height={64} radius="medium" />
      ) : (
        <>
          {refusedToEveryone(rules, visibility) ? (
            <Flash tone="warning">{t('refusedToEveryone')}</Flash>
          ) : null}
          {rules.length === 0 ? (
            <p className="m-0 text-body-medium text-fg-subtle">{t('empty')}</p>
          ) : (
            <ul className="m-0 flex list-none flex-col divide-y divide-[var(--borderColor-muted)] rounded-medium border border-border-default p-0">
              {rules.map((rule) => {
                const effect = ruleEffect(rule, visibility)
                return (
                  <li
                    key={rule.id}
                    className={cn(
                      'flex items-center gap-3 px-4 py-2.5',
                      effect === 'inactive' && 'opacity-70',
                    )}
                  >
                    <Badge tone={EFFECT_TONE[effect]}>{t(`effect.${effect}`)}</Badge>
                    <code className="min-w-0 flex-1 truncate font-mono text-body-medium">
                      {rule.cidr}
                    </code>
                    <CopyButton value={rule.cidr} label={copy('value', { value: rule.cidr })} />
                    <Button
                      variant="invisible"
                      size="small"
                      aria-label={t('remove', { cidr: rule.cidr })}
                      loading={view.removingId === rule.id}
                      onClick={() => view.remove(rule.id)}
                    >
                      <IconTrash />
                    </Button>
                  </li>
                )
              })}
            </ul>
          )}
          {view.removeError === null ? null : (
            <Flash tone="danger">{messageOf(view.removeError)}</Flash>
          )}
        </>
      )}

      <form onSubmit={submit} className="flex flex-col gap-3 sm:flex-row sm:items-start">
        <div className="sm:w-40">
          <Field label={t('mode')}>
            <Select
              size="large"
              value={mode}
              options={[
                { value: 'allow', label: t('allow') },
                { value: 'deny', label: t('deny') },
              ]}
              onChange={(event) => setMode(event.target.value === 'allow' ? 'allow' : 'deny')}
            />
          </Field>
        </div>
        <div className="min-w-0 flex-1">
          <Field label={t('cidr')} error={messageOf(view.addError)}>
            <Input
              value={cidr}
              placeholder={t('cidrPlaceholder')}
              autoComplete="off"
              spellCheck={false}
              monospace
              invalid={view.addError !== null}
              onChange={(event) => setCidr(event.target.value)}
            />
          </Field>
        </div>
        <div>
          <span aria-hidden="true" className="invisible mb-1.5 hidden text-body-medium sm:block">
            {t('add')}
          </span>
          <Button type="submit" size="large" loading={view.adding} disabled={cidr.trim() === ''}>
            {t('add')}
          </Button>
        </div>
      </form>

      <ul className="m-0 flex list-disc flex-col gap-1 pl-5 text-body-small text-fg-muted">
        <li>{t('denyWins')}</li>
        {hasInactive || visibility === 'public' ? <li>{t('allowOnPublic')}</li> : null}
        <li>{t('notIdentity')}</li>
      </ul>
    </section>
  )
}
