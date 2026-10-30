import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { Suspense } from 'react'
import { PlaybookMachines, PlaybookMachinesSkeleton } from '@/features/playbooks'

export const dynamic = 'force-dynamic'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations()
  return { title: `${t('playbooks.machines.title')} · ${t('common.appName')}` }
}

export default async function PlaybookMachinesPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  return (
    <Suspense fallback={<PlaybookMachinesSkeleton />}>
      <PlaybookMachines playbookId={id} />
    </Suspense>
  )
}
