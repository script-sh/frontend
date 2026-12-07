'use client'

import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { cn } from '@/shared/lib/cn'
import { IconArrowRight, IconFork, IconPencil, IconSparkles, IconTemplate } from '@/shared/ui/icon'

export type StartChoice = 'template' | 'blank' | 'fork' | 'describe'

export type StartChooserProps = { describable: boolean; onChoose(choice: StartChoice): void }

const ICONS: Record<StartChoice, ReactNode> = {
  template: <IconTemplate />,
  blank: <IconPencil />,
  fork: <IconFork />,
  describe: <IconSparkles />,
}

export function StartChooser({ describable, onChoose }: StartChooserProps): ReactNode {
  const t = useTranslations('playbooks.start')
  const choices: StartChoice[] = describable
    ? ['describe', 'template', 'blank', 'fork']
    : ['template', 'blank', 'fork']

  return (
    <section aria-labelledby="start-title" className="flex flex-col gap-5">
      <h2 id="start-title" className="m-0 text-title-medium">
        {t('title')}
      </h2>
      <ul className="m-0 grid list-none grid-cols-1 gap-3 p-0 sm:auto-rows-fr sm:grid-cols-2">
        {choices.map((choice) => (
          <li key={choice} className="min-w-0">
            <button
              type="button"
              onClick={() => onChoose(choice)}
              className={cn(
                'group flex h-full w-full flex-col gap-3 rounded-large border border-border-default bg-default p-4 text-left sm:p-5',
                'shadow-[var(--shadow-resting-small)] transition-[border-color,box-shadow] duration-[var(--duration-fast)] hover:border-[var(--borderColor-accent-emphasis)] hover:shadow-[var(--shadow-floating-small)]',
                choice === 'describe' &&
                  'border-[var(--borderColor-accent-muted)] bg-linear-to-br from-[var(--bgColor-accent-muted)] to-[var(--bgColor-default)]',
              )}
            >
              <span aria-hidden="true" className="flex items-center justify-between gap-2">
                <span className="inline-flex size-9 items-center justify-center rounded-control bg-accent-muted text-fg-accent">
                  {ICONS[choice]}
                </span>
                <span className="text-fg-muted transition-colors group-hover:text-fg-accent">
                  <IconArrowRight size={16} />
                </span>
              </span>
              <span className="text-title-small text-fg-default">{t(choice)}</span>
              <span className="text-body-small text-fg-muted">{t(`${choice}Hint`)}</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}
