import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { legacyPlaybookList } from '@/shared/config/routes'
import { redirect } from '@/shared/i18n/navigation'
import { AssistantPage } from '@/widgets/assistant'

export const dynamic = 'force-dynamic'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations()
  return { title: `${t('assistant.title')} · ${t('common.appName')}` }
}

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const query = new URLSearchParams()
  for (const [key, value] of Object.entries(await searchParams)) {
    const first = Array.isArray(value) ? value[0] : value
    if (first !== undefined) query.set(key, first)
  }
  const legacy = legacyPlaybookList(query)
  if (legacy !== null) redirect(legacy)
  return <AssistantPage sessionId={null} />
}
