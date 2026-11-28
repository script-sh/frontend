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
  IconResize,
} from '../icon'
import { EmbeddedPanels } from '../panel'
import { Tooltip } from '../tooltip'
import {
  clampSpan,
  HEIGHTS,
  type LayoutItem,
  move,
  resize,
  SPANS,
  type Span,
  setCollapsed,
  setHeight,
  setHidden,
  showAt,
  stepSpan,
  type WidgetHeight,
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

const HEIGHT_CLASS: Record<WidgetHeight, string> = {
  auto: '',
  s: 'max-h-[var(--widget-height-s)] overflow-y-auto',
  m: 'max-h-[var(--widget-height-m)] overflow-y-auto',
  l: 'max-h-[var(--widget-height-l)] overflow-y-auto',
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

function ResizeHandle({
  span,
  minSpan,
  onPreview,
  onCommit,
  onStep,
  label,
}: {
  span: Span
  minSpan: Span
  onPreview: (span: number) => void
  onCommit: () => void
  onStep: (direction: 1 | -1) => void
  label: string
}): ReactNode {
  const start = useRef<{ x: number; width: number; column: number } | null>(null)

  function begin(event: PointerEvent<HTMLButtonElement>) {
    const widget = event.currentTarget.closest('[data-widget]')
    const grid = widget?.parentElement
    if (!(widget instanceof HTMLElement) || !(grid instanceof HTMLElement)) return
    const style = getComputedStyle(grid)
    const gap = Number.parseFloat(style.columnGap) || 0
    const column = (grid.clientWidth - gap * 11) / 12 + gap
    start.current = { x: event.clientX, width: widget.offsetWidth + gap, column }
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  function drag(event: PointerEvent<HTMLButtonElement>) {
    if (start.current === null) return
    const { x, width, column } = start.current
    onPreview(Math.max(minSpan, Math.round((width + event.clientX - x) / column)))
  }

  function end() {
    if (start.current === null) return
    start.current = null
    onCommit()
  }

  function key(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      event.preventDefault()
      onStep(event.key === 'ArrowRight' ? 1 : -1)
    }
  }

  return (
    <Tooltip label={label} side="right">
      <button
        type="button"
        aria-label={label}
        onPointerDown={begin}
        onPointerMove={drag}
        onPointerUp={end}
        onPointerCancel={end}
        onKeyDown={key}
        className="group/resize absolute top-1/2 -right-2 z-10 flex h-16 w-4 -translate-y-1/2 cursor-ew-resize touch-none items-center justify-center"
      >
        <span className="h-10 w-1 rounded-full bg-border-neutral-emphasis transition-colors duration-[var(--duration-fast)] group-hover/resize:bg-accent-emphasis group-focus-visible/resize:bg-accent-emphasis" />
        <span className="sr-only">{span}</span>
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
  const span = preview ?? item.span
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
        'group/widget widget-in relative flex min-w-0 flex-col rounded-large border bg-default shadow-[var(--shadow-resting-medium)]',
        SPAN_CLASS[span],
        editing ? 'border-dashed border-border-neutral-emphasis' : 'border-border-default',
        sortable.isDragging && 'z-20 opacity-80 shadow-[var(--shadow-floating-small)]',
      )}
    >
      <header
        className={cn(
          'flex min-h-12 items-center gap-2 px-4 py-2',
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
              <HeightPicker
                value={item.height}
                onChange={(height) => onChange((layout) => setHeight(layout, item.id, height))}
              />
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
        <div
          className={cn('min-h-0', widget.flush ? null : 'px-4 py-4', HEIGHT_CLASS[item.height])}
        >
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
        <ResizeHandle
          span={span}
          minSpan={minOf(widget)}
          label={t('resize')}
          onPreview={(next) => setPreview(clampSpan(next, minOf(widget)))}
          onCommit={() => {
            if (preview !== null)
              onChange((layout) => resize(layout, item.id, preview, minOf(widget)))
            setPreview(null)
          }}
          onStep={(direction) =>
            onChange((layout) => stepSpan(layout, item.id, direction, minOf(widget)))
          }
        />
      ) : null}
    </section>
  )
}

function HeightPicker({
  value,
  onChange,
}: {
  value: WidgetHeight
  onChange: (height: WidgetHeight) => void
}): ReactNode {
  const t = useTranslations('common.board')
  return (
    <fieldset
      aria-label={t('height')}
      className="m-0 mr-1 inline-flex min-w-0 rounded-medium border border-border-default bg-muted p-0.5"
    >
      {HEIGHTS.map((height) => (
        <Tooltip key={height} label={t(`heights.${height}`)}>
          <button
            type="button"
            aria-pressed={value === height}
            aria-label={t(`heights.${height}`)}
            onClick={() => onChange(height)}
            className={cn(
              'rounded-small px-1.5 py-0.5 font-mono text-body-small uppercase',
              value === height
                ? 'bg-default text-fg-default shadow-[var(--shadow-resting-small)]'
                : 'text-fg-subtle hover:text-fg-default',
            )}
          >
            {height === 'auto' ? <IconResize size={12} className="rotate-90" /> : height}
          </button>
        </Tooltip>
      ))}
    </fieldset>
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
              className="grid grid-flow-row-dense grid-cols-12 items-start gap-4"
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
