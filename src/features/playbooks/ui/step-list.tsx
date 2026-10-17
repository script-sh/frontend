'use client'

import {
  closestCenter,
  DndContext,
  type DragEndEvent,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { useTranslations } from 'next-intl'
import { type ReactNode, useState } from 'react'
import type { StepIssueView } from '../model/playbook-error'
import type { StepDraft } from '../model/step-draft'
import type { EditorAction } from '../model/use-playbook-draft'
import { StepRow } from './step-row'

const DRAG_ACTIVATION_DISTANCE = 4

export type StepListProps = {
  steps: readonly StepDraft[]
  issues: ReadonlyMap<string, StepIssueView>
  dispatch(action: EditorAction): void
}

export function StepList({ steps, issues, dispatch }: StepListProps): ReactNode {
  const t = useTranslations('playbooks.editor')
  const [announcement, setAnnouncement] = useState('')

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: DRAG_ACTIVATION_DISTANCE } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  const move = (key: string, to: number): void => {
    if (to < 0 || to >= steps.length) return
    dispatch({ type: 'moveStep', key, to })
    setAnnouncement(t('moved', { position: to + 1, total: steps.length }))
  }

  const onDragEnd = (event: DragEndEvent): void => {
    const over = event.over
    if (over === null || over.id === event.active.id) return
    const to = steps.findIndex((step) => step.key === over.id)
    if (to === -1) return
    move(String(event.active.id), to)
  }

  return (
    <div>
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
        <SortableContext
          items={steps.map((step) => step.key)}
          strategy={verticalListSortingStrategy}
        >
          <ol className="flex list-none flex-col gap-3">
            {steps.map((step, index) => (
              <StepRow
                key={step.key}
                step={step}
                index={index}
                total={steps.length}
                issues={issues}
                dispatch={dispatch}
                onMove={move}
              />
            ))}
          </ol>
        </SortableContext>
      </DndContext>
      <p aria-live="polite" className="sr-only">
        {announcement}
      </p>
    </div>
  )
}
