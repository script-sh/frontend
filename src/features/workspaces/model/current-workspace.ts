import { useSyncExternalStore } from 'react'
import type { Workspace } from '../api/workspaces'

const keyFor = (userId: number): string => `sh:workspace:${userId}`

const listeners = new Set<() => void>()

function read(userId: number | null): string | null {
  if (userId === null) return null
  try {
    return localStorage.getItem(keyFor(userId))
  } catch {
    return null
  }
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function storeWorkspace(userId: number | null, id: string | null): void {
  if (userId === null) return
  try {
    if (id === null) localStorage.removeItem(keyFor(userId))
    else localStorage.setItem(keyFor(userId), id)
  } catch {
    return
  } finally {
    for (const listener of listeners) listener()
  }
}

export function useStoredWorkspace(userId: number | null): string | null {
  return useSyncExternalStore(
    subscribe,
    () => read(userId),
    () => null,
  )
}

export function resolveCurrent(
  workspaces: Workspace[] | undefined,
  stored: string | null,
): Workspace | undefined {
  if (workspaces === undefined) return undefined
  return (
    workspaces.find((workspace) => workspace.id === stored) ??
    workspaces.find((workspace) => workspace.kind === 'personal')
  )
}

export function scopeOf(workspaces: Workspace[] | undefined, stored: string | null): string | null {
  if (workspaces === undefined) return stored
  const current = resolveCurrent(workspaces, stored)
  return current === undefined || current.kind === 'personal' ? null : current.id
}
