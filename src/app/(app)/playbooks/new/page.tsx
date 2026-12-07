import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { PlaybookEditor } from '@/features/playbooks'

export const dynamic = 'force-dynamic'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations()
  return { title: `${t('playbooks.editor.newTitle')} · ${t('common.appName')}` }
}

export default async function NewPlaybookPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const { from } = await searchParams
  return (
    <div className="mx-auto max-w-[var(--container-lg)] px-6 py-8">
      <PlaybookEditor mode="create" seedFrom={typeof from === 'string' ? from : undefined} />
    </div>
  )
}
