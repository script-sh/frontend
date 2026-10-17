'use client'

import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { routes } from '@/shared/config/routes'
import { Button } from '@/shared/ui/button'
import { IconPlus } from '@/shared/ui/icon'
import { Link } from '@/shared/ui/link'
import { Panel } from '@/shared/ui/panel'

export function ListEmptyState(): ReactNode {
  const t = useTranslations('playbooks.list.empty')

  return (
    <Panel className="px-6 py-10 text-center">
      <h2 className="text-title-small">{t('title')}</h2>
      <p className="mx-auto mt-2 max-w-[var(--container-md)] text-body-medium text-fg-muted">
        {t('body')}
      </p>
      <Link href={routes.newPlaybook()} variant="plain" className="mt-6 inline-block">
        <Button variant="primary" leadingIcon={<IconPlus />}>
          {t('cta')}
        </Button>
      </Link>
    </Panel>
  )
}
