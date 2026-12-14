import type { InventorySections } from '../api/inventory'

export const INVENTORY_TABS = ['packages', 'python', 'node', 'containers', 'images'] as const

export type InventoryTab = (typeof INVENTORY_TABS)[number]

export type TableCell = string | number

export type TableLabels = {
  manual: string
  automatic: string
  security: string
  none: string
}

export type InventoryTable = { columns: readonly string[]; rows: TableCell[][] }

export const ROWS_SHOWN = 500

export const TABLE_COLUMNS: Record<InventoryTab, readonly string[]> = {
  packages: ['name', 'version', 'installed', 'size', 'update'],
  python: ['library', 'version', 'location'],
  node: ['package', 'version', 'location'],
  containers: ['name', 'image', 'state', 'ports'],
  images: ['tags', 'id', 'size'],
}

export function packageRows(sections: InventorySections, labels: TableLabels): TableCell[][] {
  const packages = sections.packages
  if (packages === undefined) return []
  const updates = new Map(packages.upgradable.map((update) => [update.name, update]))
  const manual = new Set(packages.manual)
  return Object.entries(packages.packages)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([name, detail]) => {
      const update = updates.get(name)
      return [
        name,
        detail.version,
        manual.has(name) ? labels.manual : labels.automatic,
        Math.round(detail.size_kb / 1024),
        update === undefined
          ? labels.none
          : update.security
            ? `${update.candidate} (${labels.security})`
            : update.candidate,
      ]
    })
}

export function tableRows(
  sections: InventorySections,
  tab: InventoryTab,
  labels: TableLabels,
): TableCell[][] {
  switch (tab) {
    case 'packages':
      return packageRows(sections, labels)
    case 'python':
      return (sections.python?.items ?? []).map((item) => [item.name, item.version, item.location])
    case 'node':
      return (sections.node?.items ?? []).map((item) => [item.name, item.version, item.location])
    case 'containers':
      return (sections.containers?.items ?? []).map((item) => [
        item.name,
        item.image,
        item.state,
        item.ports.join(', '),
      ])
    case 'images':
      return (sections.images?.items ?? []).map((item) => [
        item.tags.length === 0 ? item.id : item.tags.join(', '),
        item.id,
        item.size_mb,
      ])
  }
}

export function filterRows(rows: TableCell[][], text: string): TableCell[][] {
  const needle = text.trim().toLowerCase()
  if (needle === '') return rows
  return rows.filter((row) => row.some((cell) => String(cell).toLowerCase().includes(needle)))
}
