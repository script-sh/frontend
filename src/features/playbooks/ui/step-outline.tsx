'use client'

import {
  closestCenter,
  DndContext,
  type DragEndEvent,
  DragOverlay,
  type DragStartEvent,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { useTranslations } from 'next-intl'
import { type ReactNode, useState } from 'react'
import { cn } from '@/shared/lib/cn'
import { useReducedMotion } from '@/shared/lib/use-reduced-motion'
import { IconGrip } from '@/shared/ui/icon'
import { describeStep } from '../model/describe-step'
import { sentenceStep } from '../model/draft-sentence'
import type { StepDraft } from '../model/step-draft'
import { ModuleMark } from './module-mark'
import { StepSentenceText } from './read-only-step'

const DRAG_ACTIVATION_DISTANCE = 4

export function stepDomId(index: number): string {
  return `playbook-step-${index}`
}

export type StepOutlineProps = {
  steps: readonly StepDraft[]
  selectedKey: string | null
  erroredIndices: ReadonlySet<number>
  onSelect(key: string): void
  onMove(key: string, to: number): void
}

export function StepOutline({
  steps,
  selectedKey,
  erroredIndices,
  onSelect,
  onMove,
}: StepOutlineProps): ReactNode {
  const t = useTranslations('playbooks.editor')
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: DRAG_ACTIVATION_DISTANCE } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  const [dragging, setDragging] = useState<string | null>(null)
  const draggedIndex = steps.findIndex((step) => step.key === dragging)
  const dragged = draggedIndex === -1 ? null : (steps[draggedIndex] ?? null)

  const onDragStart = (event: DragStartEvent): void => setDragging(String(event.active.id))

  const onDragEnd = (event: DragEndEvent): void => {
    setDragging(null)
    const over = event.over
    if (over === null || over.id === event.active.id) return
    const to = steps.findIndex((step) => step.key === over.id)
    if (to === -1) return
    onMove(String(event.active.id), to)
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      onDragCancel={() => setDragging(null)}
    >
      <SortableContext items={steps.map((step) => step.key)} strategy={verticalListSortingStrategy}>
        <ol aria-label={t('outline')} className="m-0 flex list-none flex-col gap-0.5 p-0">
          {steps.map((step, index) => (
            <OutlineRow
              key={step.key}
              step={step}
              index={index}
              selected={step.key === selectedKey}
              errored={erroredIndices.has(index)}
              onSelect={() => onSelect(step.key)}
            />
          ))}
        </ol>
      </SortableContext>
      <DragOverlay dropAnimation={{ duration: 180, easing: 'cubic-bezier(0.2, 0, 0, 1)' }}>
        {dragged === null ? null : (
          <div className="drag-lift flex items-center gap-2.5 rounded-medium border border-[var(--borderColor-accent-emphasis)] bg-default py-1.5 pr-3 pl-2 shadow-[var(--shadow-floating-small)]">
            <span className="text-fg-muted">
              <IconGrip />
            </span>
            <span className="w-5 shrink-0 text-right text-body-small text-fg-subtle tabular-nums">
              {draggedIndex + 1}
            </span>
            <ModuleMark module={dragged.payload.module} />
            <span className="min-w-0 flex-1 truncate text-body-small text-fg-default">
              <RowText step={dragged} index={draggedIndex} />
            </span>
          </div>
        )}
      </DragOverlay>
    </DndContext>
  )
}

function OutlineRow({
  step,
  index,
  selected,
  errored,
  onSelect,
}: {
  step: StepDraft
  index: number
  selected: boolean
  errored: boolean
  onSelect(): void
}): ReactNode {
  const t = useTranslations('playbooks.editor')
  const reducedMotion = useReducedMotion()
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: step.key })

  return (
    <li
      id={stepDomId(index)}
      ref={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition: reducedMotion ? undefined : transition,
      }}
      className={cn(
        'step-arrive group relative flex items-center gap-1 rounded-medium transition-colors duration-[var(--duration-fast)]',
        isDragging
          ? 'border border-[var(--borderColor-accent-muted)] border-dashed bg-transparent opacity-50'
          : selected
            ? 'bg-accent-muted'
            : 'hover:bg-neutral-muted',
      )}
    >
      <button
        type="button"
        ref={setActivatorNodeRef}
        aria-label={t('dragHandle')}
        className="cursor-grab touch-none rounded-small p-1 text-fg-subtle opacity-40 transition-opacity group-hover:opacity-100 focus-visible:opacity-100 active:cursor-grabbing"
        {...attributes}
        {...listeners}
      >
        <IconGrip />
      </button>
      <button
        type="button"
        aria-current={selected ? 'step' : undefined}
        onClick={onSelect}
        className="flex min-w-0 flex-1 items-center gap-2.5 py-1.5 pr-2 text-left"
      >
        <span className="w-5 shrink-0 text-right text-body-small text-fg-subtle tabular-nums">
          {index + 1}
        </span>
        <ModuleMark module={step.payload.module} />
        <span
          className={cn(
            'min-w-0 flex-1 truncate text-body-small',
            selected ? 'text-fg-default' : 'text-fg-muted group-hover:text-fg-default',
          )}
        >
          <RowText step={step} index={index} />
        </span>
        {errored ? (
          <span
            role="img"
            aria-label={t('hasProblem')}
            className="size-2 shrink-0 rounded-full bg-[var(--fgColor-danger)]"
          />
        ) : null}
      </button>
    </li>
  )
}

function RowText({ step, index }: { step: StepDraft; index: number }): ReactNode {
  const t = useTranslations('playbooks.editor')
  const modules = useTranslations('playbooks.modules')
  if (describeStep(step).trim() !== '') return <StepSentenceText step={sentenceStep(step, index)} />
  return (
    <>
      {modules(step.payload.module)}
      <span className="text-fg-subtle"> · {t('notFilled')}</span>
    </>
  )
}
