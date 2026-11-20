import type { ReactNode } from 'react'
import { ExploreShell } from '@/widgets/app-shell'
import { AssistantFloat } from '@/widgets/assistant'

export default function ExploreLayout({ children }: { children: ReactNode }) {
  return <ExploreShell floating={<AssistantFloat />}>{children}</ExploreShell>
}
