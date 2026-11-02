import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { PlaybookActivity } from '@/features/playbooks'

export const dynamic = 'force-dynamic'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations()
  return { title: `${t('playbooks.nav.activity')} · ${t('common.appName')}` }
}

export default async function PlaybookActivityPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  return <PlaybookActivity playbookId={id} />
}
