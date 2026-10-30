'use client'

import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { routes } from '@/shared/config/routes'
import { BrandMark } from '@/shared/ui/brand-mark'
import { Button } from '@/shared/ui/button'
import { IconPlus } from '@/shared/ui/icon'
import { Link } from '@/shared/ui/link'

const STEPS = ['describe', 'publish', 'run'] as const

export function ListEmptyState(): ReactNode {
  const t = useTranslations('playbooks')

  return (
    <div className="relative overflow-hidden rounded-xlarge border border-border-default bg-default px-6 py-14 text-center shadow-[var(--shadow-resting-medium)] sm:px-12">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{ backgroundImage: 'var(--brand-glow)' }}
      />
      <div className="relative mx-auto flex max-w-lg flex-col items-center gap-4">
        <BrandMark size={48} />
        <h2 className="m-0 text-title-medium">{t('list.empty.title')}</h2>
        <p className="m-0 text-body-medium text-fg-muted">{t('list.empty.body')}</p>
        <Link href={routes.newPlaybook()} variant="plain" tabIndex={-1} className="mt-2">
          <Button variant="primary" size="large" leadingIcon={<IconPlus />}>
            {t('list.empty.cta')}
          </Button>
        </Link>
      </div>
      <ol className="relative mx-auto mt-12 grid max-w-2xl list-none gap-3 p-0 text-left sm:grid-cols-3">
        {STEPS.map((step, index) => (
          <li
            key={step}
            className="flex flex-col gap-1.5 rounded-large border border-border-muted bg-muted p-4"
          >
            <span className="font-mono text-body-small text-fg-accent">0{index + 1}</span>
            <span className="text-body-medium text-weight-medium">
              {t(`delivery.howItWorks.${step}.title`)}
            </span>
            <span className="text-body-small text-fg-muted">
              {t(`delivery.howItWorks.${step}.body`)}
            </span>
          </li>
        ))}
      </ol>
    </div>
  )
}
