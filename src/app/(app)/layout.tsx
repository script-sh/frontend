import type { ReactNode } from 'react'
import { RequireSession } from '@/features/session'
import { AppShell } from '@/widgets/app-shell'

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <RequireSession>
      <AppShell>{children}</AppShell>
    </RequireSession>
  )
}
