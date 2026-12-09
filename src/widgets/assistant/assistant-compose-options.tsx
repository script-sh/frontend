import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import type { AssistantAccessMode } from '@/features/assistant'
import {
  isEveryTarget,
  OS_TARGET_LABEL,
  OS_TARGETS,
  type OsTargetValue,
  targetsLabel,
} from '@/features/playbooks'
import type { AssistantMode } from '@/shared/config/routes'
import { cn } from '@/shared/lib/cn'
import { IconChevronDown, IconFileCode, IconServer, IconSparkle } from '@/shared/ui/icon'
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

export function AssistantComposeOptions({
  mode,
  access,
  accessModes,
  accessBlocked,
  onAccessChange,
  targets,
  disabled,
  onModeChange,
  onTargetsChange,
}: {
  mode: AssistantMode
  access: AssistantAccessMode
  accessModes: AssistantAccessMode[]
  accessBlocked: boolean
  onAccessChange(value: AssistantAccessMode): void
  targets: OsTargetValue[]
  disabled: boolean
  onModeChange(value: AssistantMode): void
  onTargetsChange(value: OsTargetValue[]): void
}): ReactNode {
  const t = useTranslations('assistant.modes')
  const permissions = useTranslations('assistant.access')
  const playbooks = useTranslations('playbooks')
  const playbook = mode === 'playbook'
  const allTargets = isEveryTarget(targets)
  const targetLabel = targetsLabel(targets, playbooks('anyLinux'))

  return (
    <fieldset
      aria-label={t('composeOptions')}
      className="m-0 flex min-w-0 flex-wrap gap-1 border-0 p-0"
    >
      <Menu modal={false}>
        <MenuTrigger
          type="button"
          disabled={disabled}
          aria-label={t('currentMode', { mode: t(mode) })}
          className={cn(CHIP, playbook ? 'bg-accent-muted text-fg-accent' : 'text-fg-muted')}
        >
          {playbook ? <IconFileCode /> : <IconSparkle />}
          <span>{t(mode)}</span>
          <IconChevronDown />
        </MenuTrigger>
        <MenuContent side="top" align="start" sideOffset={10}>
          <MenuLabel>{t('label')}</MenuLabel>
          <MenuRadioGroup
            value={mode}
            onValueChange={(value) => {
              if (value === 'general' || value === 'playbook') onModeChange(value)
            }}
          >
            <MenuRadioItem value="general">{t('general')}</MenuRadioItem>
            <MenuRadioItem value="playbook">{t('playbook')}</MenuRadioItem>
          </MenuRadioGroup>
        </MenuContent>
      </Menu>
      <Menu modal={false}>
        <MenuTrigger
          type="button"
          disabled={disabled || (accessModes.length < 2 && access === 'normal')}
          aria-label={permissions('current', { mode: permissions(access) })}
          className={cn(
            CHIP,
            access === 'normal' && 'text-fg-muted',
            access === 'read' && 'bg-accent-muted text-fg-accent',
            access === 'auto' && 'bg-attention-muted text-fg-attention',
          )}
        >
          <span>{permissions(access)}</span>
          {accessModes.length > 1 || access !== 'normal' ? <IconChevronDown /> : null}
        </MenuTrigger>
        <MenuContent side="top" align="start" sideOffset={10} className="max-w-72">
          <MenuLabel>{permissions('label')}</MenuLabel>
          <MenuRadioGroup
            value={access}
            onValueChange={(value) => {
              const next = accessModes.find((item) => item === value)
              if (next !== undefined) onAccessChange(next)
            }}
          >
            {accessModes.map((item) => (
              <MenuRadioItem key={item} value={item}>
                <span className="flex min-w-0 flex-col">
                  <span>{permissions(item)}</span>
                  <span className="text-body-small text-fg-muted">
                    {permissions(`${item}Hint`)}
                  </span>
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
      {accessBlocked ? (
        <span role="status" className="basis-full px-2.5 text-body-small text-fg-muted">
          {permissions('unavailable')}
        </span>
      ) : access === 'auto' ? (
        <span className="basis-full px-2.5 text-body-small text-fg-muted">
          {permissions('autoCommand')}
        </span>
      ) : null}
    </fieldset>
  )
}
