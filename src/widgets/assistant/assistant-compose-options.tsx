import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import type { ChatMode } from '@/features/assistant'
import {
  isEveryTarget,
  OS_TARGET_LABEL,
  OS_TARGETS,
  type OsTargetValue,
  targetsLabel,
} from '@/features/playbooks'
import { cn } from '@/shared/lib/cn'
import { IconChevronDown, IconEye, IconFileCode, IconServer, IconSparkle } from '@/shared/ui/icon'
import {
  Menu,
  MenuCheckboxItem,
  MenuContent,
  MenuLabel,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuTrigger,
} from '@/shared/ui/menu'

const CHIP =
  'inline-flex min-w-0 max-w-full items-center gap-1.5 rounded-full px-2.5 py-1.5 text-body-small text-weight-medium hover:bg-hover focus-visible:outline-2 disabled:opacity-60'

const MODE_ICON = { ask: IconEye, playbook: IconFileCode, normal: IconSparkle } as const

export function AssistantComposeOptions({
  mode,
  modes,
  targets,
  disabled,
  onModeChange,
  onTargetsChange,
  children,
}: {
  mode: ChatMode
  modes: readonly ChatMode[]
  targets: OsTargetValue[]
  disabled: boolean
  onModeChange(value: ChatMode): void
  onTargetsChange(value: OsTargetValue[]): void
  children?: ReactNode
}): ReactNode {
  const t = useTranslations('assistant.modes')
  const playbooks = useTranslations('playbooks')
  const playbook = mode === 'playbook'
  const allTargets = isEveryTarget(targets)
  const targetLabel = targetsLabel(targets, playbooks('anyLinux'))
  const Icon = MODE_ICON[mode]

  return (
    <fieldset
      aria-label={t('composeOptions')}
      className="m-0 flex min-w-0 flex-wrap gap-1 border-0 p-0"
    >
      <Menu modal={false}>
        <MenuTrigger
          type="button"
          disabled={disabled || modes.length < 2}
          aria-label={t('currentMode', { mode: t(mode) })}
          className={cn(
            CHIP,
            mode === 'normal' ? 'text-fg-muted' : 'bg-accent-muted text-fg-accent',
          )}
        >
          <Icon />
          <span>{t(mode)}</span>
          {modes.length > 1 ? <IconChevronDown /> : null}
        </MenuTrigger>
        <MenuContent side="top" align="start" sideOffset={10} className="max-w-72">
          <MenuLabel>{t('label')}</MenuLabel>
          <MenuRadioGroup
            value={mode}
            onValueChange={(value) => {
              const next = modes.find((item) => item === value)
              if (next !== undefined) onModeChange(next)
            }}
          >
            {modes.map((item) => (
              <MenuRadioItem key={item} value={item}>
                <span className="flex min-w-0 flex-col">
                  <span>{t(item)}</span>
                  <span className="text-body-small text-fg-muted">{t(`${item}Hint`)}</span>
                </span>
              </MenuRadioItem>
            ))}
          </MenuRadioGroup>
        </MenuContent>
      </Menu>
      {playbook ? (
        <Menu modal={false}>
          <MenuTrigger
            type="button"
            disabled={disabled}
            aria-label={t('targets', { targets: targetLabel })}
            className={cn(CHIP, 'text-fg-muted')}
          >
            <IconServer className="shrink-0" />
            <span className="truncate">{targetLabel}</span>
            <IconChevronDown className="shrink-0" />
          </MenuTrigger>
          <MenuContent side="top" align="start" sideOffset={10}>
            <MenuLabel>{t('targetLabel')}</MenuLabel>
            <MenuCheckboxItem
              checked={allTargets}
              onSelect={() => onTargetsChange([...OS_TARGETS])}
            >
              {playbooks('anyLinux')}
            </MenuCheckboxItem>
            <MenuSeparator />
            {OS_TARGETS.map((os) => (
              <MenuCheckboxItem
                key={os}
                checked={targets.includes(os)}
                disabled={targets.length === 1 && targets.includes(os)}
                onSelect={(event) => event.preventDefault()}
                onCheckedChange={(checked) =>
                  onTargetsChange(
                    OS_TARGETS.filter((target) =>
                      target === os ? checked : targets.includes(target),
                    ),
                  )
                }
              >
                {OS_TARGET_LABEL[os]}
              </MenuCheckboxItem>
            ))}
          </MenuContent>
        </Menu>
      ) : null}
      {children}
    </fieldset>
  )
}
