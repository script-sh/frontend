import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { PlaybookScript } from '@/features/playbooks'

export const dynamic = 'force-dynamic'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations()
  return { title: `${t('playbooks.nav.script')} · ${t('common.appName')}` }
}

export default async function PlaybookScriptPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return <PlaybookScript playbookId={id} />
}
