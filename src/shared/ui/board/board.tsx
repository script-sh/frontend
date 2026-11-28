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
  rectSortingStrategy,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { useTranslations } from 'next-intl'
import {
  type ComponentType,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
  useRef,
  useState,
} from 'react'
import { cn } from '@/shared/lib/cn'
import { HelpTip, Popover, PopoverContent, PopoverTrigger } from '../help-tip'
import {
  IconBoard,
  IconCheck,
  IconChevronDown,
  IconEyeOff,
  IconGrip,
  IconPlus,
  IconReset,
} from '../icon'
import { EmbeddedPanels } from '../panel'
import { Tooltip } from '../tooltip'
import {
  clampRows,
  clampSpan,
  type LayoutItem,
  move,
  resize,
  SPANS,
  type Span,
  setCollapsed,
  setHidden,
  setRows,
  showAt,
  stepRows,
  stepSpan,
  type WidgetPlacement,
} from './board-layout'
import { useBoardLayout } from './use-board-layout'

export type WidgetDefinition<C> = WidgetPlacement & {
  icon: ReactNode
  title: string
  description: string
  hint?: ReactNode
  spotlight?: string
  flush?: boolean
  available?: (context: C) => boolean
  Summary?: ComponentType<{ context: C }>
  Body: ComponentType<{ context: C }>
}

export type BoardProps<C> = {
  label: string
  storageKey: string | null
  widgets: ReadonlyArray<WidgetDefinition<C>>
  context: C
  toolbar?: ReactNode
}

const SPAN_CLASS: Record<Span, string> = {
  3: 'col-span-12 @2xl:col-span-6 @4xl:col-span-3',
  4: 'col-span-12 @2xl:col-span-6 @4xl:col-span-4',
  6: 'col-span-12 @2xl:col-span-6',
  8: 'col-span-12 @4xl:col-span-8',
  12: 'col-span-12',
}

const ROW_CLASS: Record<number, string> = {
  1: 'row-span-1',
  2: 'row-span-2',
  3: 'row-span-3',
  4: 'row-span-4',
  5: 'row-span-5',
  6: 'row-span-6',
  7: 'row-span-7',
  8: 'row-span-8',
  9: 'row-span-9',
  10: 'row-span-10',
  11: 'row-span-11',
  12: 'row-span-12',
  13: 'row-span-13',
  14: 'row-span-14',
}

function minOf<C>(widget: WidgetDefinition<C>): Span {
  return widget.minSpan ?? SPANS[0]
}

function IconButton({
  label,
  onClick,
  children,
  pressed,
}: {
  label: string
  onClick?: () => void
  children: ReactNode
  pressed?: boolean
}): ReactNode {
  return (
    <Tooltip label={label}>
      <button
        type="button"
        aria-label={label}
        aria-pressed={pressed}
        onClick={onClick}
        className="inline-flex size-7 items-center justify-center rounded-medium text-fg-subtle transition-colors duration-[var(--duration-fast)] hover:bg-hover hover:text-fg-default"
      >
        {children}
      </button>
    </Tooltip>
  )
}

type Axis = 'x' | 'y'

function ResizeHandle({
  axis,
  value,
  onPreview,
  onCommit,
  onStep,
  label,
}: {
  axis: Axis
  value: number
  onPreview: (units: number) => void
  onCommit: () => void
  onStep: (direction: 1 | -1) => void
  label: string
}): ReactNode {
  const start = useRef<{ from: number; size: number; unit: number } | null>(null)

  function begin(event: PointerEvent<HTMLButtonElement>) {
    const widget = event.currentTarget.closest('[data-widget]')
    const grid = widget?.parentElement
    if (!(widget instanceof HTMLElement) || !(grid instanceof HTMLElement)) return
    const style = getComputedStyle(grid)
    if (axis === 'x') {
      const gap = Number.parseFloat(style.columnGap) || 0
      const unit = (grid.clientWidth - gap * 11) / 12 + gap
      start.current = { from: event.clientX, size: widget.offsetWidth + gap, unit }
    } else {
      const gap = Number.parseFloat(style.rowGap) || 0
      const unit = (Number.parseFloat(style.gridAutoRows) || 0) + gap
      if (unit <= 0) return
      start.current = { from: event.clientY, size: widget.offsetHeight + gap, unit }
    }
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  function drag(event: PointerEvent<HTMLButtonElement>) {
    if (start.current === null) return
    const { from, size, unit } = start.current
    const moved = (axis === 'x' ? event.clientX : event.clientY) - from
    onPreview(Math.round((size + moved) / unit))
  }

  function end() {
    if (start.current === null) return
    start.current = null
    onCommit()
  }

  const keys = axis === 'x' ? ['ArrowLeft', 'ArrowRight'] : ['ArrowUp', 'ArrowDown']

  function key(event: KeyboardEvent<HTMLButtonElement>) {
    const index = keys.indexOf(event.key)
    if (index === -1) return
    event.preventDefault()
    onStep(index === 1 ? 1 : -1)
  }

  return (
    <Tooltip label={label} side={axis === 'x' ? 'right' : 'bottom'}>
      <button
        type="button"
        aria-label={label}
        onPointerDown={begin}
        onPointerMove={drag}
        onPointerUp={end}
        onPointerCancel={end}
        onKeyDown={key}
        className={cn(
          'group/resize absolute z-10 flex touch-none items-center justify-center',
          axis === 'x'
            ? 'top-1/2 -right-2 h-16 w-4 -translate-y-1/2 cursor-ew-resize'
            : 'left-1/2 -bottom-2 h-4 w-16 -translate-x-1/2 cursor-ns-resize',
        )}
      >
        <span
          className={cn(
            'rounded-full bg-border-neutral-emphasis transition-colors duration-[var(--duration-fast)] group-hover/resize:bg-accent-emphasis group-focus-visible/resize:bg-accent-emphasis',
            axis === 'x' ? 'h-10 w-1' : 'h-1 w-10',
          )}
        />
        <span className="sr-only">{value}</span>
      </button>
    </Tooltip>
  )
}

function WidgetFrame<C>({
  widget,
  item,
  editing,
  context,
  onChange,
}: {
  widget: WidgetDefinition<C>
  item: LayoutItem
  editing: boolean
  context: C
  onChange: (next: (layout: { items: LayoutItem[] }) => { items: LayoutItem[] }) => void
}): ReactNode {
  const t = useTranslations('common.board')
  const sortable = useSortable({ id: item.id, disabled: !editing })
  const [preview, setPreview] = useState<Span | null>(null)
  const [previewRows, setPreviewRows] = useState<number | null>(null)
  const span = preview ?? item.span
  const rows = previewRows ?? item.rows
  const { Body, Summary } = widget
  const open = editing || !item.collapsed

  return (
    <section
      ref={sortable.setNodeRef}
      data-widget={item.id}
      data-spotlight={widget.spotlight}
      aria-label={widget.title}
      style={{
        transform: CSS.Translate.toString(sortable.transform),
        transition: sortable.transition,
      }}
      className={cn(
        'group/widget widget-in relative flex min-h-0 min-w-0 flex-col rounded-large border bg-default shadow-[var(--shadow-resting-medium)]',
        SPAN_CLASS[span],
        ROW_CLASS[open ? rows : 1],
        editing ? 'border-dashed border-border-neutral-emphasis' : 'border-border-default',
        sortable.isDragging && 'z-20 opacity-80 shadow-[var(--shadow-floating-small)]',
      )}
    >
      <header
        className={cn(
          'flex h-12 shrink-0 items-center gap-2 px-4',
          open ? 'border-border-muted border-b' : null,
        )}
      >
        {editing ? (
          <Tooltip label={t('drag')}>
            <button
              type="button"
              ref={sortable.setActivatorNodeRef}
              aria-label={t('dragNamed', { name: widget.title })}
              className="-ml-1.5 inline-flex size-7 cursor-grab touch-none items-center justify-center rounded-medium text-fg-subtle hover:bg-hover hover:text-fg-default active:cursor-grabbing"
              {...sortable.attributes}
              {...sortable.listeners}
            >
              <IconGrip />
            </button>
          </Tooltip>
        ) : null}
        <span className="inline-flex text-fg-subtle" aria-hidden="true">
          {widget.icon}
        </span>
        <h2 className="m-0 min-w-0 truncate text-body-medium text-weight-semibold">
          {widget.title}
        </h2>
        {widget.hint === undefined ? null : (
          <HelpTip label={t('about', { name: widget.title })}>{widget.hint}</HelpTip>
        )}
        <div className="ml-auto flex min-w-0 items-center gap-1">
          {Summary === undefined || editing ? null : <Summary context={context} />}
          {editing ? (
            <>
              <IconButton
                label={t('hide')}
                onClick={() => onChange((layout) => setHidden(layout, item.id, true))}
              >
                <IconEyeOff />
              </IconButton>
            </>
          ) : (
            <IconButton
              label={item.collapsed ? t('expand') : t('collapse')}
              pressed={!item.collapsed}
              onClick={() => onChange((layout) => setCollapsed(layout, item.id, !item.collapsed))}
            >
              <IconChevronDown
                className={cn(
                  'transition-transform duration-[var(--duration-fast)]',
                  item.collapsed ? '-rotate-90' : null,
                )}
              />
            </IconButton>
          )}
        </div>
      </header>
      {open ? (
        <div className={cn('min-h-0 flex-1 overflow-y-auto', widget.flush ? null : 'px-4 py-4')}>
          {widget.flush ? (
            <EmbeddedPanels>
              <Body context={context} />
            </EmbeddedPanels>
          ) : (
            <Body context={context} />
          )}
        </div>
      ) : null}
      {editing ? (
        <>
          <ResizeHandle
            axis="x"
            value={span}
            label={t('resize')}
            onPreview={(next) =>
              setPreview(clampSpan(Math.max(next, minOf(widget)), minOf(widget)))
            }
            onCommit={() => {
              if (preview !== null)
                onChange((layout) => resize(layout, item.id, preview, minOf(widget)))
              setPreview(null)
            }}
            onStep={(direction) =>
              onChange((layout) => stepSpan(layout, item.id, direction, minOf(widget)))
            }
          />
          <ResizeHandle
            axis="y"
            value={rows}
            label={t('resizeHeight')}
            onPreview={(next) => setPreviewRows(clampRows(next))}
            onCommit={() => {
              if (previewRows !== null) onChange((layout) => setRows(layout, item.id, previewRows))
              setPreviewRows(null)
            }}
            onStep={(direction) => onChange((layout) => stepRows(layout, item.id, direction))}
          />
        </>
      ) : null}
    </section>
  )
}

function AddWidget<C>({
  hidden,
  onAdd,
}: {
  hidden: ReadonlyArray<WidgetDefinition<C>>
  onAdd: (id: string) => void
}): ReactNode {
  const t = useTranslations('common.board')
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="inline-flex h-[var(--control-small-size)] items-center gap-1.5 rounded-control border border-border-default bg-[var(--button-default-bgColor-rest)] px-2.5 text-body-small text-fg-default text-weight-medium hover:bg-[var(--button-default-bgColor-hover)]"
        >
          <IconPlus />
          {t('add')}
          {hidden.length > 0 ? (
            <span className="rounded-full bg-neutral-muted px-1.5 text-body-small text-fg-muted">
              {hidden.length}
            </span>
          ) : null}
        </button>
      </PopoverTrigger>
      <PopoverContent label={t('add')}>
        {hidden.length === 0 ? (
          <p className="m-0 px-2.5 py-3 text-body-small text-fg-muted">{t('allShown')}</p>
        ) : (
          <ul className="m-0 flex list-none flex-col p-0">
            {hidden.map((widget) => (
              <li key={widget.id}>
                <button
                  type="button"
                  onClick={() => onAdd(widget.id)}
                  className="flex w-full items-start gap-3 rounded-medium px-2.5 py-2 text-left hover:bg-hover"
                >
                  <span className="mt-0.5 inline-flex text-fg-subtle">{widget.icon}</span>
                  <span className="flex min-w-0 flex-col">
                    <span className="text-body-medium text-fg-default text-weight-medium">
                      {widget.title}
                    </span>
                    <span className="text-body-small text-fg-muted">{widget.description}</span>
                  </span>
                  <IconPlus className="mt-0.5 ml-auto shrink-0 text-fg-subtle" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </PopoverContent>
    </Popover>
  )
}

export function Board<C>({
  label,
  storageKey,
  widgets,
  context,
  toolbar,
}: BoardProps<C>): ReactNode {
  const t = useTranslations('common.board')
  const { layout, change, reset } = useBoardLayout(storageKey, widgets)
  const [editing, setEditing] = useState(false)
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  const byId = new Map(widgets.map((widget) => [widget.id, widget]))
  const usable = layout.items.flatMap((item) => {
    const widget = byId.get(item.id)
    if (widget === undefined || (widget.available !== undefined && !widget.available(context)))
      return []
    return [{ item, widget }]
  })
  const shown = usable.filter(({ item }) => !item.hidden)
  const hidden = usable.filter(({ item }) => item.hidden).map(({ widget }) => widget)

  function dragEnd(event: DragEndEvent) {
    const over = event.over?.id
    if (over === undefined || over === event.active.id) return
    change((current) => move(current, String(event.active.id), String(over)))
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex min-h-8 flex-wrap items-center gap-2">
        {toolbar}
        <div className="ml-auto flex items-center gap-2">
          {editing ? (
            <>
              <AddWidget
                hidden={hidden}
                onAdd={(id) => change((current) => showAt(current, id, null))}
              />
              <Tooltip label={t('resetHint')}>
                <button
                  type="button"
                  onClick={reset}
                  className="inline-flex h-[var(--control-small-size)] items-center gap-1.5 rounded-control px-2.5 text-body-small text-fg-muted text-weight-medium hover:bg-hover hover:text-fg-default"
                >
                  <IconReset />
                  {t('reset')}
                </button>
              </Tooltip>
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="inline-flex h-[var(--control-small-size)] items-center gap-1.5 rounded-control bg-[var(--button-primary-bgColor-rest)] px-2.5 text-body-small text-[var(--button-primary-fgColor)] text-weight-medium hover:bg-[var(--button-primary-bgColor-hover)]"
              >
                <IconCheck />
                {t('done')}
              </button>
            </>
          ) : (
            <Tooltip label={t('customizeHint')}>
              <button
                type="button"
                onClick={() => setEditing(true)}
                className="inline-flex h-[var(--control-small-size)] items-center gap-1.5 rounded-control px-2.5 text-body-small text-fg-muted text-weight-medium hover:bg-hover hover:text-fg-default"
              >
                <IconBoard />
                {t('customize')}
              </button>
            </Tooltip>
          )}
        </div>
      </div>
      {editing ? (
        <p className="m-0 rounded-medium bg-[var(--board-drop-bgColor)] px-3 py-2 text-body-small text-fg-muted">
          {t('editingHint')}
        </p>
      ) : null}
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={dragEnd}>
        <SortableContext items={shown.map(({ item }) => item.id)} strategy={rectSortingStrategy}>
          <div className="@container">
            <div
              data-board={label}
              className="grid auto-rows-[var(--board-row-height)] grid-flow-row-dense grid-cols-12 gap-4"
            >
              {shown.map(({ item, widget }) => (
                <WidgetFrame
                  key={item.id}
                  widget={widget}
                  item={item}
                  editing={editing}
                  context={context}
                  onChange={change}
                />
              ))}
            </div>
          </div>
        </SortableContext>
      </DndContext>
    </div>
  )
}
