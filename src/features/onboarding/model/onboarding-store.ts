import { useSyncExternalStore } from 'react'
import { CHECKLIST_IDS, type ChecklistId } from './checklist'

export type ConnectStep = 'offered' | 'skipped' | null

export type OnboardingState = {
  tourDone: boolean
  dismissed: boolean
  ticks: readonly ChecklistId[]
  connect: ConnectStep
}

const DEFAULT_STATE: OnboardingState = {
  tourDone: false,
  dismissed: false,
  ticks: [],
  connect: null,
}

const keyFor = (userId: number): string => `sh:onboarding:${userId}`

const listeners = new Set<() => void>()
const memory = new Map<string, string>()
const snapshots = new Map<string, { raw: string | null; state: OnboardingState }>()

function isChecklistId(value: unknown): value is ChecklistId {
  return CHECKLIST_IDS.some((id) => id === value)
}

export function parseOnboarding(raw: string | null): OnboardingState {
  if (raw === null) return DEFAULT_STATE
  try {
    const value: unknown = JSON.parse(raw)
    if (typeof value !== 'object' || value === null) return DEFAULT_STATE
    const { tour, dismissed, ticks, connect } = value as {
      tour?: unknown
      dismissed?: unknown
      ticks?: unknown
      connect?: unknown
    }
    return {
      tourDone: tour === 'done',
      dismissed: dismissed === true,
      ticks: Array.isArray(ticks) ? ticks.filter(isChecklistId) : [],
      connect: connect === 'offered' || connect === 'skipped' ? connect : null,
    }
  } catch {
    return DEFAULT_STATE
  }
}

function readRaw(key: string): string | null {
  try {
    return localStorage.getItem(key) ?? memory.get(key) ?? null
  } catch {
    return memory.get(key) ?? null
  }
}

export function readOnboarding(userId: number): OnboardingState {
  const key = keyFor(userId)
  const raw = readRaw(key)
  const cached = snapshots.get(key)
  if (cached !== undefined && cached.raw === raw) return cached.state
  const state = parseOnboarding(raw)
  snapshots.set(key, { raw, state })
  return state
}

function write(userId: number, change: (state: OnboardingState) => OnboardingState): void {
  const key = keyFor(userId)
  const next = change(readOnboarding(userId))
  const raw = JSON.stringify({
    tour: next.tourDone ? 'done' : null,
    dismissed: next.dismissed,
    ticks: next.ticks,
    connect: next.connect,
  })
  memory.set(key, raw)
  try {
    localStorage.setItem(key, raw)
  } catch {
    return
  } finally {
    for (const listener of listeners) listener()
  }
}

export function finishTour(userId: number): void {
  write(userId, (state) => ({ ...state, tourDone: true }))
}

export function restartTour(userId: number): void {
  write(userId, (state) => ({ ...state, tourDone: false }))
}

export function offerConnect(userId: number): boolean {
  if (readOnboarding(userId).connect !== null) return false
  write(userId, (state) => ({ ...state, connect: 'offered' }))
  return true
}

export function skipConnect(userId: number): void {
  write(userId, (state) => ({ ...state, connect: 'skipped' }))
}

export function setDismissed(userId: number, dismissed: boolean): void {
  write(userId, (state) => ({ ...state, dismissed }))
}

export function toggleTick(userId: number, id: ChecklistId): void {
  write(userId, (state) => ({
    ...state,
    ticks: state.ticks.includes(id)
      ? state.ticks.filter((tick) => tick !== id)
      : [...state.ticks, id],
  }))
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function useOnboarding(userId: number | null): OnboardingState | null {
  return useSyncExternalStore(
    subscribe,
    () => (userId === null ? null : readOnboarding(userId)),
    () => null,
  )
}
