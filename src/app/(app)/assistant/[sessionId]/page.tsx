import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { AssistantPage } from '@/widgets/assistant'

export const dynamic = 'force-dynamic'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations()
  return { title: `${t('assistant.title')} · ${t('common.appName')}` }
}

export default async function ChatPage({ params }: { params: Promise<{ sessionId: string }> }) {
  const { sessionId } = await params
  return <AssistantPage sessionId={sessionId} />
}
