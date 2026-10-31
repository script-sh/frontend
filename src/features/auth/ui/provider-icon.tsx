import type { ReactNode } from 'react'
import { IconGitHub, IconGoogle } from '@/shared/ui/icon'
import type { OAuthProvider } from '../api/oauth'

export const PROVIDER_NAME: Record<OAuthProvider, string> = {
  github: 'GitHub',
  google: 'Google',
}

export function ProviderIcon({ provider }: { provider: OAuthProvider }): ReactNode {
  return provider === 'github' ? <IconGitHub /> : <IconGoogle />
}
