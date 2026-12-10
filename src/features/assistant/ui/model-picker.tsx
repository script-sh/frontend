'use client'

import { useLocale, useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { cn } from '@/shared/lib/cn'
import { usd } from '@/shared/lib/format/usd'
import { IconBrain, IconChevronDown, IconSparkles, IconStar } from '@/shared/ui/icon'
import {
  Menu,
  MenuContent,
  MenuLabel,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuTrigger,
} from '@/shared/ui/menu'
import type { AssistantState, ChatModelChoice, Effort, ModelRef } from '../api/assistant'
import { chosenModel, type HeldChoice, refOf } from '../model/chat-choice'

const CHIP =
  'inline-flex min-w-0 max-w-full items-center gap-1.5 rounded-full px-2.5 py-1.5 text-body-small text-weight-medium text-fg-muted hover:bg-hover focus-visible:outline-2 disabled:opacity-60'

const STATIC_CHIP =
  'inline-flex min-w-0 max-w-full items-center gap-1.5 px-2.5 py-1.5 text-body-small text-weight-medium text-fg-muted'

const DEFAULT_EFFORT = 'default'

export function useModelName(): (entry: ChatModelChoice) => string {
  const t = useTranslations('assistant.models')
  return (entry) =>
    entry.label ?? entry.name ?? entry.model ?? (entry.source === 'platform' ? t('platform') : '')
}

export function groupedModels(
  models: readonly ChatModelChoice[],
): { provider: string | null; entries: ChatModelChoice[] }[] {
  const groups: { provider: string | null; entries: ChatModelChoice[] }[] = []
  const usable = models.filter((entry) => entry.usable)
  const platform = usable.filter((entry) => entry.source === 'platform')
  if (platform.length > 0) groups.push({ provider: null, entries: platform })
  for (const entry of usable) {
    if (entry.source === 'platform') continue
    const name = entry.provider_name ?? ''
    const group = groups.find((item) => item.provider === name)
    if (group === undefined) groups.push({ provider: name, entries: [entry] })
    else group.entries.push(entry)
  }
  return groups
}

function ModelFacts({ entry }: { entry: ChatModelChoice }): ReactNode {
  const t = useTranslations('assistant.models')
  const locale = useLocale()
  const tokens =
    entry.context_window === null
      ? null
      : new Intl.NumberFormat(locale, { notation: 'compact' }).format(entry.context_window)
  const prices =
    entry.input_usd_per_mtok !== null && entry.output_usd_per_mtok !== null
      ? t('prices', {
          input: usd(entry.input_usd_per_mtok),
          output: usd(entry.output_usd_per_mtok),
        })
      : entry.source === 'platform'
        ? null
        : t('noPrice')
  const facts = [tokens === null ? null : t('context', { tokens }), prices].filter(
    (fact) => fact !== null,
  )
  if (facts.length === 0) return null
  return <span className="text-body-small text-fg-muted">{facts.join(' · ')}</span>
}

export function ModelPicker({
  status,
  choice,
  disabled,
  onModelChange,
  onEffortChange,
}: {
  status: AssistantState
  choice: HeldChoice
  disabled: boolean
  onModelChange(model: ModelRef | null): void
  onEffortChange(effort: Effort | null): void
}): ReactNode {
  const t = useTranslations('assistant.models')
  const nameOf = useModelName()
  const chosen = chosenModel(choice, status)
  const groups = groupedModels(status.models ?? [])
  const count = groups.reduce((total, group) => total + group.entries.length, 0)
  if (chosen === undefined) return null
  const name = nameOf(chosen)
  const efforts = chosen.efforts

  return (
    <>
      {count < 2 ? (
        <span className={STATIC_CHIP} title={t('current', { model: name })}>
          <IconSparkles className="shrink-0" />
          <span className="truncate">{name}</span>
        </span>
      ) : (
        <Menu modal={false}>
          <MenuTrigger
            type="button"
            disabled={disabled}
            aria-label={t('current', { model: name })}
            className={CHIP}
          >
            <IconSparkles className="shrink-0" />
            <span className="max-w-48 truncate">{name}</span>
            <IconChevronDown className="shrink-0" />
          </MenuTrigger>
          <MenuContent
            side="top"
            align="start"
            sideOffset={10}
            className="max-h-96 max-w-96 overflow-y-auto"
          >
            <MenuRadioGroup
              value={chosen.id}
              onValueChange={(id) => {
                const entry = status.models?.find((item) => item.id === id)
                if (entry === undefined) return
                onModelChange(entry.is_default ? null : refOf(entry))
              }}
            >
              {groups.map((group, index) => (
                <div key={group.provider ?? 'platform'}>
                  {index > 0 ? <MenuSeparator /> : null}
                  <MenuLabel>{group.provider ?? t('platformGroup')}</MenuLabel>
                  {group.entries.map((entry) => (
                    <MenuRadioItem key={entry.id} value={entry.id}>
                      <span className="flex min-w-0 flex-col">
                        <span className="flex items-center gap-1.5">
                          <span className="truncate">{nameOf(entry)}</span>
                          {entry.is_default ? (
                            <span className="inline-flex shrink-0 items-center gap-1 text-body-small text-fg-muted">
                              <IconStar size={12} />
                              {t('default')}
                            </span>
                          ) : null}
                        </span>
                        <ModelFacts entry={entry} />
                      </span>
                    </MenuRadioItem>
                  ))}
                </div>
              ))}
            </MenuRadioGroup>
          </MenuContent>
        </Menu>
      )}
      {efforts.length === 0 ? null : (
        <Menu modal={false}>
          <MenuTrigger
            type="button"
            disabled={disabled}
            aria-label={t('effort', { effort: t(`efforts.${choice.effort ?? DEFAULT_EFFORT}`) })}
            className={cn(CHIP, choice.effort === null ? '' : 'bg-accent-muted text-fg-accent')}
          >
            <IconBrain className="shrink-0" />
            <span>{t(`efforts.${choice.effort ?? DEFAULT_EFFORT}`)}</span>
            <IconChevronDown className="shrink-0" />
          </MenuTrigger>
          <MenuContent side="top" align="start" sideOffset={10} className="max-w-72">
            <MenuLabel>{t('effortLabel')}</MenuLabel>
            <p className="m-0 px-2.5 pb-1 text-body-small text-fg-muted">{t('effortHint')}</p>
            <MenuRadioGroup
              value={choice.effort ?? DEFAULT_EFFORT}
              onValueChange={(value) =>
                onEffortChange(efforts.find((effort) => effort === value) ?? null)
              }
            >
              <MenuRadioItem value={DEFAULT_EFFORT}>{t('efforts.default')}</MenuRadioItem>
              {efforts.map((effort) => (
                <MenuRadioItem key={effort} value={effort}>
                  {t(`efforts.${effort}`)}
                </MenuRadioItem>
              ))}
            </MenuRadioGroup>
          </MenuContent>
        </Menu>
      )}
    </>
  )
}
