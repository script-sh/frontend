export const TOUR_STEPS = [
  'assistant',
  'playbooks',
  'explore',
  'fleet',
  'requests',
  'settings',
] as const

export type TourStep = (typeof TOUR_STEPS)[number]

export const TOUR_ATTRIBUTE = 'data-tour'
export const TOUR_ACTIVE_ATTRIBUTE = 'data-tour-active'

export function tourAnchor(root: ParentNode, step: TourStep): HTMLElement | null {
  return root.querySelector<HTMLElement>(`[${TOUR_ATTRIBUTE}="${step}"]`)
}

export function presentSteps(root: ParentNode): TourStep[] {
  return TOUR_STEPS.filter((step) => {
    const anchor = tourAnchor(root, step)
    return anchor !== null && anchor.getClientRects().length > 0
  })
}
