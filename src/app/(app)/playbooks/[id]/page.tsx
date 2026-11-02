import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { PlaybookOverview } from '@/features/playbooks'

export const dynamic = 'force-dynamic'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations()
  return { title: `${t('playbooks.nav.overview')} · ${t('common.appName')}` }
}

export default async function PlaybookPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return <PlaybookOverview playbookId={id} />
}
