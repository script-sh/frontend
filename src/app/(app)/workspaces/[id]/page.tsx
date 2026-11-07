import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { WorkspacePage as WorkspacePageWidget } from '@/widgets/workspace-page'

export const dynamic = 'force-dynamic'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations()
  return { title: `${t('workspaces.settings.title')} · ${t('common.appName')}` }
}

export default async function WorkspacePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return <WorkspacePageWidget id={id} />
}
