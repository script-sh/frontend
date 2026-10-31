import { apiPaths, type CatalogParams } from '@/shared/config/api-paths'
import { apiJson, apiVoid } from '@/shared/lib/http/client'
import type { StepResponse } from './types'

export type CatalogItem = {
  playbook_id: string
  title: string
  author: { kind: 'user' | 'organization'; name: string }
  tags: string[]
  os_target: string
  version_id: string
  version_number: number
  step_count: number
  published_at: string
  pulls_30d: number
  forks: number
}

export type CatalogPage = { items: CatalogItem[]; total: number }

export type CatalogReview = { verdict: string; risk_score: number | null; summary: string | null }

export type CatalogDetail = CatalogItem & {
  steps: StepResponse[]
  required_variables: string[]
  review: CatalogReview | null
}

export type Listing = { listed: boolean; listed_at: string | null }

export function getCatalog(params: CatalogParams): Promise<CatalogPage> {
  return apiJson<CatalogPage>({ path: apiPaths.catalog(params), auth: 'none' })
}

export function getCatalogEntry(id: string): Promise<CatalogDetail> {
  return apiJson<CatalogDetail>({ path: apiPaths.catalogEntry(id), auth: 'none' })
}

export function getListing(playbookId: string): Promise<Listing> {
  return apiJson<Listing>({ path: apiPaths.playbookListing(playbookId), auth: 'required' })
}

export function putListing(playbookId: string): Promise<Listing> {
  return apiJson<Listing>({
    path: apiPaths.playbookListing(playbookId),
    method: 'PUT',
    auth: 'required',
  })
}

export function deleteListing(playbookId: string): Promise<void> {
  return apiVoid({ path: apiPaths.playbookListing(playbookId), method: 'DELETE', auth: 'required' })
}
