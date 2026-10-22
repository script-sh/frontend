import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { PlaybookSettings } from '@/features/playbooks'

export const dynamic = 'force-dynamic'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations()
  return { title: `${t('playbooks.nav.settings')} · ${t('common.appName')}` }
}

export default async function PlaybookSettingsPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  return <PlaybookSettings playbookId={id} />
}
