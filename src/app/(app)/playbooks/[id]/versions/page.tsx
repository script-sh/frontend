import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { Suspense } from 'react'
import { VersionHistory, VersionHistorySkeleton } from '@/features/playbooks'

export const dynamic = 'force-dynamic'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations()
  return { title: `${t('playbooks.versions.history')} · ${t('common.appName')}` }
}

export default async function VersionHistoryPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return (
    <Suspense fallback={<VersionHistorySkeleton />}>
      <VersionHistory playbookId={id} />
    </Suspense>
  )
}
