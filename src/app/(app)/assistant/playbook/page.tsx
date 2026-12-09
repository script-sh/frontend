import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { AssistantPage } from '@/widgets/assistant'

export const dynamic = 'force-dynamic'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations()
  return { title: `${t('assistant.modes.heading')} · ${t('common.appName')}` }
}

export default function PlaybookAssistantPage() {
  return <AssistantPage sessionId={null} mode="playbook" />
}
