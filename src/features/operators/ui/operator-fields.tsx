'use client'

import { useTranslations } from 'next-intl'
import { type ReactNode, useState } from 'react'
import { translateKey } from '@/shared/i18n/translate-key'
import { Field } from '@/shared/ui/field'
import { Input } from '@/shared/ui/input'
import { Segmented } from '@/shared/ui/segmented'
import { Skeleton } from '@/shared/ui/skeleton'
import type { Capability, Limits, OperatorKind, PlaybookChoice, Risk } from '../api/operators'
import type { FormField } from '../model/error-key'
import {
  capabilitiesUpTo,
  LIMIT_BOUNDS,
  LIMIT_FIELDS,
  type OperatorForm,
  riskChoices,
} from '../model/operator-form'

function Checklist<T extends string>({
  legend,
  items,
  chosen,
  onToggle,
}: {
  legend: string
  items: ReadonlyArray<{ value: T; label: string; hint?: string }>
  chosen: readonly T[]
  onToggle(value: T): void
}): ReactNode {
  return (
    <fieldset className="m-0 flex max-h-56 flex-col gap-2 overflow-y-auto rounded-medium border border-border-default p-3">
      <legend className="sr-only">{legend}</legend>
      {items.map((item) => (
        <label key={item.value} className="flex cursor-pointer items-start gap-2 text-body-medium">
          <input
            type="checkbox"
            className="mt-1 size-4 accent-[var(--fgColor-default)]"
            checked={chosen.includes(item.value)}
            onChange={() => onToggle(item.value)}
          />
          <span className="flex min-w-0 flex-col">
            <span className="truncate font-mono text-body-small">{item.label}</span>
            {item.hint === undefined ? null : (
              <span className="text-body-small text-fg-muted">{item.hint}</span>
            )}
          </span>
        </label>
      ))}
    </fieldset>
  )
}

function toggled<T>(list: readonly T[], value: T): T[] {
  return list.includes(value) ? list.filter((item) => item !== value) : [...list, value]
}

export function OperatorFields({
  form,
  onChange,
  current,
  capabilities,
  playbooks,
  errors,
  kind = 'external',
}: {
  form: OperatorForm
  onChange(next: OperatorForm): void
  current: Risk | null
  capabilities: Capability[] | undefined
  playbooks: PlaybookChoice[] | undefined
  errors: Partial<Record<FormField, string>>
  kind?: OperatorKind
}): ReactNode {
  const t = useTranslations('operators.form')
  const root = useTranslations()
  const [limitsOpen, setLimitsOpen] = useState(false)
  const showLimits = limitsOpen || errors.limits !== undefined
  const message = (value: string | undefined): string | undefined =>
    value === undefined
      ? undefined
      : value.startsWith('operators.')
        ? translateKey(root, value)
        : value
  const set = (patch: Partial<OperatorForm>): void => onChange({ ...form, ...patch })

  return (
    <div className="flex flex-col gap-4">
      {kind === 'external' ? (
        <Field label={t('name')} error={message(errors.name)}>
          <Input
            value={form.name}
            maxLength={60}
            autoComplete="off"
            onChange={(event) => set({ name: event.target.value })}
          />
        </Field>
      ) : null}

      <div className="flex flex-col gap-1.5">
        <span className="text-body-medium text-weight-medium">{t('risk')}</span>
        <Segmented<Risk>
          label={t('risk')}
          value={form.risk}
          options={riskChoices(current).map((risk) => ({ value: risk, label: t(`risks.${risk}`) }))}
          onChange={(risk) => set({ risk })}
        />
        <span className="text-body-small text-fg-muted">{t(`riskHints.${form.risk}`)}</span>
      </div>

      <div className="flex flex-col gap-2">
        <span className="text-body-medium text-weight-medium">{t('capabilities')}</span>
        <Segmented<'all' | 'chosen'>
          label={t('capabilities')}
          value={form.capabilities.kind}
          options={[
            { value: 'all', label: t('allCapabilities') },
            { value: 'chosen', label: t('chosen') },
          ]}
          onChange={(kind) =>
            set({ capabilities: kind === 'all' ? { kind } : { kind, names: [] } })
          }
        />
        {form.capabilities.kind === 'chosen' ? (
          capabilities === undefined ? (
            <Skeleton height={48} radius="medium" />
          ) : (
            <Checklist
              legend={t('capabilities')}
              items={capabilitiesUpTo(capabilities, form.risk).map((capability) => ({
                value: capability.name,
                label: capability.name,
                hint: capability.summary,
              }))}
              chosen={form.capabilities.names}
              onToggle={(name) =>
                form.capabilities.kind === 'chosen'
                  ? set({
                      capabilities: {
                        kind: 'chosen',
                        names: toggled(form.capabilities.names, name),
                      },
                    })
                  : undefined
              }
            />
          )
        ) : null}
        {errors.capabilities === undefined ? null : (
          <span className="text-body-small text-fg-danger">{message(errors.capabilities)}</span>
        )}
      </div>

      <div className="flex flex-col gap-2">
        <span className="text-body-medium text-weight-medium">{t('machines')}</span>
        <Segmented<'all' | 'selector'>
          label={t('machines')}
          value={form.machines.kind}
          options={[
            { value: 'all', label: t('allMachines') },
            { value: 'selector', label: t('bySelector') },
          ]}
          onChange={(kind) => set({ machines: kind === 'all' ? { kind } : { kind, selector: '' } })}
        />
        {form.machines.kind === 'selector' ? (
          <Field
            label={t('selector')}
            description={t('selectorHint')}
            error={message(errors.selector)}
          >
            <Input
              value={form.machines.selector}
              placeholder="role=web,env=prod"
              className="font-mono"
              onChange={(event) =>
                set({ machines: { kind: 'selector', selector: event.target.value } })
              }
            />
          </Field>
        ) : null}
      </div>

      <div className="flex flex-col gap-2">
        <span className="text-body-medium text-weight-medium">{t('playbooks')}</span>
        <Segmented<'all' | 'chosen'>
          label={t('playbooks')}
          value={form.playbooks.kind}
          options={[
            { value: 'all', label: t('allPlaybooks') },
            { value: 'chosen', label: t('chosen') },
          ]}
          onChange={(kind) => set({ playbooks: kind === 'all' ? { kind } : { kind, ids: [] } })}
        />
        {form.playbooks.kind === 'chosen' ? (
          playbooks === undefined ? (
            <Skeleton height={48} radius="medium" />
          ) : playbooks.length === 0 ? (
            <p className="m-0 text-body-small text-fg-subtle">{t('noPlaybooks')}</p>
          ) : (
            <Checklist
              legend={t('playbooks')}
              items={playbooks.map((playbook) => ({ value: playbook.id, label: playbook.title }))}
              chosen={form.playbooks.ids}
              onToggle={(id) =>
                form.playbooks.kind === 'chosen'
                  ? set({ playbooks: { kind: 'chosen', ids: toggled(form.playbooks.ids, id) } })
                  : undefined
              }
            />
          )
        ) : null}
        {errors.playbook_ids === undefined ? null : (
          <span className="text-body-small text-fg-danger">{message(errors.playbook_ids)}</span>
        )}
      </div>

      <div className="flex flex-col gap-2">
        <button
          type="button"
          aria-expanded={showLimits}
          onClick={() => setLimitsOpen(!showLimits)}
          className="w-fit text-left text-body-medium text-weight-medium"
        >
          {t('limits')} ·{' '}
          <span className="text-fg-muted text-weight-normal">
            {t('limitsSummary', { ...form.limits })}
          </span>
        </button>
        {showLimits ? (
          <div className="grid grid-cols-2 gap-3">
            {LIMIT_FIELDS.map((field: keyof Limits) => (
              <Field
                key={field}
                label={t(`limitNames.${field}`)}
                description={t('between', LIMIT_BOUNDS[field])}
              >
                <Input
                  type="number"
                  min={LIMIT_BOUNDS[field].min}
                  max={LIMIT_BOUNDS[field].max}
                  value={String(form.limits[field])}
                  onChange={(event) =>
                    set({ limits: { ...form.limits, [field]: Number(event.target.value) } })
                  }
                />
              </Field>
            ))}
            {errors.limits === undefined ? null : (
              <span className="col-span-2 text-body-small text-fg-danger">
                {message(errors.limits)}
              </span>
            )}
          </div>
        ) : null}
        {kind === 'assistant' ? (
          <span className="text-body-small text-fg-muted">{t('assistantLimits')}</span>
        ) : null}
      </div>
    </div>
  )
}
