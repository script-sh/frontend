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
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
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

  const onDragEnd = (event: DragEndEvent): void => {
    const over = event.over
    if (over === null || over.id === event.active.id) return
    const to = steps.findIndex((step) => step.key === over.id)
    if (to === -1) return
    onMove(String(event.active.id), to)
  }

  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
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
  const modules = useTranslations('playbooks.modules')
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
  const filled = describeStep(step).trim() !== ''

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
        selected ? 'bg-accent-muted' : 'hover:bg-neutral-muted',
        isDragging ? 'z-10 bg-default shadow-[var(--shadow-floating-small)]' : null,
      )}
    >
      <button
        type="button"
        ref={setActivatorNodeRef}
        aria-label={t('dragHandle')}
        className="cursor-grab rounded-small p-1 text-fg-subtle opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100 active:cursor-grabbing"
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
          {filled ? (
            <StepSentenceText step={sentenceStep(step, index)} />
          ) : (
            <>
              {modules(step.payload.module)}
              <span className="text-fg-subtle"> · {t('notFilled')}</span>
            </>
          )}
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
