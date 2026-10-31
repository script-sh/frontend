import type { ReactNode } from 'react'
import { ExploreShell } from '@/widgets/app-shell'

export default function ExploreLayout({ children }: { children: ReactNode }) {
  return <ExploreShell>{children}</ExploreShell>
}
