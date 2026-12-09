import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { AssistantPage } from '@/widgets/assistant'

export const dynamic = 'force-dynamic'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations()
  return { title: `${t('assistant.title')} · ${t('common.appName')}` }
}

export default async function ChatPage({
  params,
  searchParams,
}: {
  params: Promise<{ sessionId: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const { sessionId } = await params
  const { mode } = await searchParams
  return (
    <AssistantPage
      sessionId={sessionId}
      mode={mode === 'playbook' || mode === 'general' ? mode : undefined}
    />
  )
}
