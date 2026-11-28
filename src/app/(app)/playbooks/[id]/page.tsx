import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { PlaybookView } from '@/features/playbooks'

export const dynamic = 'force-dynamic'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations()
  return { title: `${t('playbooks.nav.overview')} · ${t('common.appName')}` }
}

export default async function PlaybookPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const { id } = await params
  const { view } = await searchParams
  return <PlaybookView playbookId={id} view={view === 'script' ? 'script' : 'steps'} />
}
