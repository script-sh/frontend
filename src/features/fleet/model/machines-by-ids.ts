import type { MachinePage, MachineSummary } from '../api/fleet'

export const MACHINE_LOOKUP_PAGE = 200

export type MachineLookup = { found: Map<string, MachineSummary>; missing: string[] }

export async function resolveMachines(
  ids: readonly string[],
  fetchPage: (page: number) => Promise<MachinePage>,
  pageSize: number,
): Promise<MachineLookup> {
  const wanted = new Set(ids)
  const found = new Map<string, MachineSummary>()
  for (let page = 0; wanted.size > found.size; page += 1) {
    const result = await fetchPage(page)
    for (const machine of result.items) {
      if (wanted.has(machine.id)) found.set(machine.id, machine)
    }
    if ((page + 1) * pageSize >= result.total || result.items.length === 0) break
  }
  return { found, missing: [...wanted].filter((id) => !found.has(id)) }
}
