'use client'

import { useTranslations } from 'next-intl'
import { type ReactNode, useEffect, useId, useRef, useState } from 'react'
import { Button } from '@/shared/ui/button'
import { presentSteps, TOUR_ACTIVE_ATTRIBUTE, type TourStep, tourAnchor } from '../model/tour'
import { AnchoredCard, useEscape, useReturnFocus } from './anchored-card'

export function Tour({ onClose }: { onClose(finished: boolean): void }): ReactNode {
  const [steps, setSteps] = useState<TourStep[] | null>(null)

  useEffect(() => {
    setSteps(presentSteps(document))
  }, [])

  if (steps === null || steps.length === 0) return null
  return <TourCard steps={steps} onClose={onClose} />
}

function TourCard({
  steps,
  onClose,
}: {
  steps: TourStep[]
  onClose(finished: boolean): void
}): ReactNode {
  const t = useTranslations('onboarding.tour')
  const [index, setIndex] = useState(0)
  const [anchor, setAnchor] = useState<HTMLElement | null>(null)
  const cardRef = useRef<HTMLDivElement | null>(null)
  const titleId = useId()
  const bodyId = useId()
  const step = steps[Math.min(index, steps.length - 1)] ?? steps[0]
  const last = index >= steps.length - 1

  useEscape(() => onClose(false))
  useReturnFocus(() => null)

  useEffect(() => {
    if (step === undefined) return
    const element = tourAnchor(document, step)
    setAnchor(element)
    element?.setAttribute(TOUR_ACTIVE_ATTRIBUTE, '')
    return () => element?.removeAttribute(TOUR_ACTIVE_ATTRIBUTE)
  }, [step])

  useEffect(() => {
    if (anchor === null) return
    cardRef.current?.querySelector<HTMLElement>('[data-tour-primary]')?.focus()
  }, [anchor])

  if (step === undefined) return null

  return (
    <AnchoredCard
      anchor={anchor}
      align="center"
      cardRef={cardRef}
      labelledBy={titleId}
      describedBy={bodyId}
      className="flex w-80 flex-col gap-2 p-4"
    >
      <p className="m-0 text-body-small text-fg-muted">
        {t('progress', { step: index + 1, total: steps.length })}
      </p>
      <h2 id={titleId} className="m-0 text-title-small">
        {t(`steps.${step}.title`)}
      </h2>
      <p id={bodyId} aria-live="polite" className="m-0 text-body-medium text-fg-muted">
        {t(`steps.${step}.body`)}
      </p>
      <div className="mt-2 flex items-center justify-between gap-2">
        <Button variant="invisible" size="small" onClick={() => onClose(false)}>
          {t('skip')}
        </Button>
        <div className="flex items-center gap-2">
          {index > 0 ? (
            <Button size="small" onClick={() => setIndex(index - 1)}>
              {t('back')}
            </Button>
          ) : null}
          <Button
            variant="primary"
            size="small"
            data-tour-primary=""
            onClick={() => (last ? onClose(true) : setIndex(index + 1))}
          >
            {last ? t('finish') : t('next')}
          </Button>
        </div>
      </div>
    </AnchoredCard>
  )
}
