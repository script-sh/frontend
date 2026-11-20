import type { ReactNode } from 'react'
import { RequireSession } from '@/features/session'
import { AppShell } from '@/widgets/app-shell'
import { AssistantFloat } from '@/widgets/assistant'

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <RequireSession>
      <AppShell floating={<AssistantFloat />}>{children}</AppShell>
    </RequireSession>
  )
}
