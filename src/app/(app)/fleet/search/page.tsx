import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { FleetSearch } from '@/features/inventory'

export const dynamic = 'force-dynamic'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations()
  return { title: `${t('inventory.search.title')} · ${t('common.appName')}` }
}

export default function FleetSearchPage() {
  return <FleetSearch />
}
