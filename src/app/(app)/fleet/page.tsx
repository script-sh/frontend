import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { FleetList } from '@/features/fleet'

export const dynamic = 'force-dynamic'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations()
  return { title: `${t('fleet.title')} · ${t('common.appName')}` }
}

export default function FleetPage() {
  return <FleetList />
}
