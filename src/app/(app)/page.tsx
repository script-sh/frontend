import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { Suspense } from 'react'
import { PlaybookList, PlaybookListSkeleton } from '@/features/playbooks'

export const dynamic = 'force-dynamic'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations()
  return { title: `${t('playbooks.list.title')} · ${t('common.appName')}` }
}

export default function PlaybooksPage() {
  return (
    <div className="mx-auto w-full max-w-[var(--container-lg)] px-4 py-8 md:px-10 md:py-12">
      <Suspense fallback={<PlaybookListSkeleton />}>
        <PlaybookList />
      </Suspense>
    </div>
  )
}
