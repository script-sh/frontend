export type NamePage = { items: { id: string; name: string }[]; total: number }

export async function resolveNames(
  ids: readonly string[],
  fetchPage: (page: number) => Promise<NamePage>,
  pageSize: number,
): Promise<Map<string, string>> {
  const wanted = new Set(ids)
  const found = new Map<string, string>()
  for (let page = 0; wanted.size > found.size; page += 1) {
    const result = await fetchPage(page)
    for (const machine of result.items) {
      if (wanted.has(machine.id)) found.set(machine.id, machine.name)
    }
    if ((page + 1) * pageSize >= result.total || result.items.length === 0) break
  }
  return found
}
