import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { PlaybookView } from '@/features/playbooks'

export const dynamic = 'force-dynamic'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations()
  return { title: `${t('playbooks.nav.steps')} · ${t('common.appName')}` }
}

export default async function PlaybookStepsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return <PlaybookView playbookId={id} />
}
