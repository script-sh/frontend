import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { PlaybookEditor } from '@/features/playbooks'

export const dynamic = 'force-dynamic'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations()
  return { title: `${t('playbooks.editor.newTitle')} · ${t('common.appName')}` }
}

export default function NewPlaybookPage() {
  return <PlaybookEditor mode="create" />
}
