import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { PlaybookEditor } from '@/features/playbooks'

export const dynamic = 'force-dynamic'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations()
  return { title: `${t('playbooks.nav.edit')} · ${t('common.appName')}` }
}

export default async function PlaybookEditPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return <PlaybookEditor mode="edit" playbookId={id} />
}
