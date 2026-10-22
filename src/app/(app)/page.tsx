import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { Suspense } from 'react'
import { PlaybookList, PlaybookListSkeleton } from '@/features/playbooks'
import { AppSidebar } from '@/widgets/app-sidebar'

export const dynamic = 'force-dynamic'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations()
  return { title: `${t('playbooks.list.title')} · ${t('common.appName')}` }
}

export default function PlaybooksPage() {
  return (
    <div className="mx-auto grid max-w-[var(--container-lg)] gap-6 px-4 py-8 md:grid-cols-[var(--sidebar-width)_minmax(0,1fr)]">
      <AppSidebar />
      <Suspense fallback={<PlaybookListSkeleton />}>
        <PlaybookList />
      </Suspense>
    </div>
  )
}
