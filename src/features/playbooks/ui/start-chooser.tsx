'use client'

import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { IconFork, IconPencil, IconSparkles, IconTemplate } from '@/shared/ui/icon'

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
    <section aria-labelledby="start-title" className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h2 id="start-title" className="m-0 text-title-small">
          {t('title')}
        </h2>
        <p className="m-0 text-body-small text-fg-muted">{t('subtitle')}</p>
      </div>
      <ul className="m-0 grid list-none grid-cols-1 gap-3 p-0 sm:grid-cols-2">
        {choices.map((choice) => (
          <li key={choice}>
            <button
              type="button"
              onClick={() => onChoose(choice)}
              className="flex h-full w-full items-start gap-3 rounded-large border border-border-default bg-default p-4 text-left transition-colors duration-[var(--duration-fast)] hover:border-[var(--borderColor-accent-emphasis)] hover:bg-accent-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--focus-outlineColor)]"
            >
              <span className="mt-0.5 inline-flex text-fg-accent">{ICONS[choice]}</span>
              <span className="flex flex-col gap-1">
                <span className="text-body-medium text-fg-default text-weight-medium">
                  {t(choice)}
                </span>
                <span className="text-body-small text-fg-muted">{t(`${choice}Hint`)}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}
