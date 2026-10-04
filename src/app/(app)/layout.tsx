import type { ReactNode } from 'react'
import { RequireSession } from '@/features/session'
import { AppTopbar } from '@/widgets/app-topbar'

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <RequireSession>
      <AppTopbar />
      <main id="content">{children}</main>
    </RequireSession>
  )
}
