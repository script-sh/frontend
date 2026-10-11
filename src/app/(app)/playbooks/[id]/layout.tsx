import type { ReactNode } from 'react'
import { PlaybookChrome } from '@/features/playbooks'

export default async function PlaybookLayout({
  children,
  params,
}: {
  children: ReactNode
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  return <PlaybookChrome playbookId={id}>{children}</PlaybookChrome>
}
