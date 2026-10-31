import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { Suspense } from 'react'
import { CatalogBrowser } from '@/features/playbooks'

export const dynamic = 'force-dynamic'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations()
  return { title: `${t('playbooks.catalog.title')} · ${t('common.appName')}` }
}

export default function ExplorePage() {
  return (
    <Suspense>
      <CatalogBrowser />
    </Suspense>
  )
}
