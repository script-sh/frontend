'use client'

import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { cn } from '@/shared/lib/cn'
import {
  IconBox,
  IconChart,
  IconGlobe,
  IconLayers,
  IconLock,
  IconShieldCheck,
  IconSquareTerminal,
} from '@/shared/ui/icon'
import {
  requiredVariables,
  TEMPLATE_CATEGORY,
  type TemplateCategory,
} from '../model/template-catalog'
import type { PlaybookTemplate } from '../model/templates'
import { OsMark } from './os-mark'

const CATEGORY_ICON: Record<TemplateCategory, ReactNode> = {
  web: <IconGlobe />,
  data: <IconLayers />,
  containers: <IconBox />,
  monitoring: <IconChart />,
  security: <IconShieldCheck />,
  tools: <IconSquareTerminal />,
}

const CATEGORY_COLOR: Record<TemplateCategory, string> = {
  web: 'var(--chart-cat-1)',
  data: 'var(--chart-cat-2)',
  containers: 'var(--chart-cat-3)',
  monitoring: 'var(--chart-cat-4)',
  security: 'var(--chart-cat-5)',
  tools: 'var(--chart-cat-6)',
}

export function CategoryIcon({
  category,
  size = 'medium',
}: {
  category: TemplateCategory
  size?: 'medium' | 'large'
}): ReactNode {
  const color = CATEGORY_COLOR[category]
  return (
    <span
      aria-hidden="true"
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-medium',
        size === 'large' ? 'size-11' : 'size-9',
      )}
      style={{ color, backgroundColor: `color-mix(in oklab, ${color} 14%, transparent)` }}
    >
      {CATEGORY_ICON[category]}
    </span>
  )
}

export function TemplateFacts({ template }: { template: PlaybookTemplate }): ReactNode {
  const t = useTranslations('playbooks.templates')
  const variables = requiredVariables(template).length
  return (
    <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-body-small text-fg-muted">
      <OsMark targets={template.targets} />
      <span>{t('steps', { count: template.payloads.length })}</span>
      {variables === 0 ? null : (
        <span className="inline-flex items-center gap-1">
          <IconLock />
          {t('variables', { count: variables })}
        </span>
      )}
    </span>
  )
}

export function TemplateCard({
  template,
  title,
  description,
  selected,
  onSelect,
  onUse,
}: {
  template: PlaybookTemplate
  title: string
  description: string
  selected?: boolean
  onSelect(): void
  onUse?: () => void
}): ReactNode {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onSelect}
      onDoubleClick={onUse}
      className={cn(
        'group flex h-full w-full flex-col gap-3 rounded-large border bg-default p-4 text-left',
        'transition-[border-color,box-shadow,translate] duration-[var(--duration-medium)] ease-[var(--easing)]',
        'hover:-translate-y-0.5 hover:shadow-[var(--shadow-floating-small)]',
        selected
          ? 'border-[var(--borderColor-accent-emphasis)] shadow-[0_0_0_3px_var(--focus-ringColor)]'
          : 'border-border-default shadow-[var(--shadow-resting-small)] hover:border-border-neutral-emphasis',
      )}
    >
      <span className="flex items-start gap-3">
        <CategoryIcon category={TEMPLATE_CATEGORY[template.id]} />
        <span className="flex min-w-0 flex-col gap-1">
          <span className="text-title-small text-fg-default">{title}</span>
          <span className="line-clamp-2 text-body-small text-fg-muted">{description}</span>
        </span>
      </span>
      <span className="mt-auto">
        <TemplateFacts template={template} />
      </span>
    </button>
  )
}
