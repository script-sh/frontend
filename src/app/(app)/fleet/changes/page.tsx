import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { FleetChanges } from '@/features/changes'

export const dynamic = 'force-dynamic'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations()
  return { title: `${t('changes.title')} · ${t('common.appName')}` }
}

export default function FleetChangesPage() {
  return <FleetChanges />
}
