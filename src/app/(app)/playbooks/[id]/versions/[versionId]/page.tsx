import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { VersionDetail } from '@/features/playbooks'

export const dynamic = 'force-dynamic'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations()
  return { title: `${t('playbooks.versions.history')} · ${t('common.appName')}` }
}

export default async function VersionPage({
  params,
}: {
  params: Promise<{ id: string; versionId: string }>
}) {
  const { id, versionId } = await params
  return <VersionDetail playbookId={id} versionId={versionId} />
}
