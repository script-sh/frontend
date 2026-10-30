import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { VersionCompare } from '@/features/playbooks'

export const dynamic = 'force-dynamic'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations()
  return { title: `${t('playbooks.versions.compare.action')} · ${t('common.appName')}` }
}

function single(value: string | string[] | undefined): string | null {
  return typeof value === 'string' && value.length > 0 ? value : null
}

export default async function VersionComparePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const { id } = await params
  const query = await searchParams
  return <VersionCompare playbookId={id} baseId={single(query.base)} headId={single(query.head)} />
}
