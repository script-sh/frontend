import { apiPaths } from '@/shared/config/api-paths'
import { apiJson } from '@/shared/lib/http/client'
import type { Proof } from '@/shared/lib/http/proof'
import type { SignInResponse } from './types'

export const OAUTH_PROVIDERS = ['github', 'google'] as const

export type OAuthProvider = (typeof OAUTH_PROVIDERS)[number]

export type LinkedIdentity = {
  provider: OAuthProvider
  login: string | null
  created_at: string
}

type Started = { authorize_url: string }

export function isOAuthProvider(value: string): value is OAuthProvider {
  return (OAUTH_PROVIDERS as readonly string[]).includes(value)
}

export async function getOAuthProviders(): Promise<OAuthProvider[]> {
  const body = await apiJson<{ providers: OAuthProvider[] }>({
    path: apiPaths.oauthProviders,
    auth: 'none',
  })
  return body.providers
}

export async function postOAuthStart(provider: OAuthProvider): Promise<string> {
  const body = await apiJson<Started>({
    path: apiPaths.oauthStart(provider),
    method: 'POST',
    auth: 'none',
  })
  return body.authorize_url
}

export function postOAuthCallback(
  provider: OAuthProvider,
  code: string,
  state: string,
): Promise<SignInResponse> {
  return apiJson<SignInResponse>({
    path: apiPaths.oauthCallback(provider),
    method: 'POST',
    body: { code, state },
    auth: 'none',
  })
}

export async function postOAuthLinkStart(provider: OAuthProvider, proof: Proof): Promise<string> {
  const body = await apiJson<Started>({
    path: apiPaths.oauthLinkStart(provider),
    method: 'POST',
    body: proof,
    auth: 'required',
    retryOn401: false,
  })
  return body.authorize_url
}

export function postOAuthLink(
  provider: OAuthProvider,
  code: string,
  state: string,
): Promise<LinkedIdentity> {
  return apiJson<LinkedIdentity>({
    path: apiPaths.oauthLink(provider),
    method: 'POST',
    body: { code, state },
    auth: 'required',
    retryOn401: false,
  })
}
