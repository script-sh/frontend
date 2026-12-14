import { apiPaths, type FleetSearchParams } from '@/shared/config/api-paths'
import { apiJson, apiVoid } from '@/shared/lib/http/client'

export type Upgradable = { name: string; current: string; candidate: string; security: boolean }

export type PackageDetail = {
  version: string
  source: string
  size_kb: number
  section: string
}

export type PackagesSection = {
  upgradable: Upgradable[]
  autoremovable: string[]
  residual_configs: string[]
  manual: string[]
  packages: Record<string, PackageDetail>
  truncated: boolean
}

export type LibraryItem = {
  name: string
  version: string
  location: string
  installer?: string
}

export type ContainerItem = {
  name: string
  image: string
  state: string
  ports: string[]
  created: string
}

export type ImageItem = { id: string; tags: string[]; size_mb: number; created: string }

export type InventorySections = {
  packages?: PackagesSection
  kernels?: { running: string; installed: string[] }
  python?: { items: LibraryItem[]; truncated: boolean }
  node?: { items: LibraryItem[]; truncated: boolean }
  containers?: { items: ContainerItem[] }
  images?: { items: ImageItem[] }
  reboot_required?: { required: boolean; packages: string[] }
}

export type InventoryCounts = {
  packages: number
  upgradable: number
  security_upgradable: number
  autoremovable: number
  python: number
  node: number
  containers: number
  images: number
  reboot_required: boolean
}

export type Inventory = {
  machine_id: string
  scanned_at: string
  duration_ms: number
  counts: InventoryCounts
  errors: Record<string, string>
  sections: InventorySections
}

export const SEARCH_KINDS = ['package', 'python', 'node', 'container', 'image'] as const

export type SearchKind = (typeof SEARCH_KINDS)[number]

export type SearchHit = {
  machine_id: string
  machine_name: string
  version: string
  location: string
  detail: Record<string, unknown>
}

export type SearchGroup = { kind: SearchKind; name: string; hits: SearchHit[] }

export type SearchResult = {
  items: SearchGroup[]
  total: number
  page: number
  page_size: number
}

export function getMachineInventory(id: string): Promise<Inventory> {
  return apiJson<Inventory>({ path: apiPaths.machineInventory(id), auth: 'required' })
}

export function requestScan(id: string): Promise<void> {
  return apiVoid({ path: apiPaths.machineScan(id), method: 'POST', auth: 'required' })
}

export function searchFleet(workspaceId: string, q: FleetSearchParams): Promise<SearchResult> {
  return apiJson<SearchResult>({ path: apiPaths.fleetSearch(workspaceId, q), auth: 'required' })
}
