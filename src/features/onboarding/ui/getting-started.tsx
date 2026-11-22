'use client'

import { useTranslations } from 'next-intl'
import { type ReactNode, type Ref, useEffect, useId, useRef, useState } from 'react'
import { cn } from '@/shared/lib/cn'
import { Button } from '@/shared/ui/button'
import { IconCircle, IconCircleCheck, IconClose, IconHelp } from '@/shared/ui/icon'
import { Link } from '@/shared/ui/link'
import { type ChecklistFacts, type ChecklistItem, checklistItems } from '../model/checklist'
import {
  finishTour,
  type OnboardingState,
  restartTour,
  setDismissed,
  toggleTick,
  useOnboarding,
} from '../model/onboarding-store'
import { AnchoredCard, useEscape, usePointerOutside, useReturnFocus } from './anchored-card'
import { Tour } from './tour'

export function GettingStarted({
  userId,
  facts,
  ready,
}: {
  userId: number | null
  facts: ChecklistFacts
  ready: boolean
}): ReactNode {
  const state = useOnboarding(userId)
  const [open, setOpen] = useState(false)
  const [entry, setEntry] = useState<HTMLButtonElement | null>(null)

  if (userId === null || state === null) return null
  const items = checklistItems(facts, state.ticks)

  return (
    <>
      <Entry
        state={state}
        items={items}
        entryRef={setEntry}
        open={open}
        onToggle={() => setOpen(!open)}
        onDismiss={() => setDismissed(userId, true)}
      />
      {open ? (
        <ChecklistPanel
          userId={userId}
          state={state}
          items={items}
          anchor={entry}
          onClose={() => setOpen(false)}
        />
      ) : null}
      {ready && !state.tourDone ? (
        <Tour
          onClose={(finished) => {
            finishTour(userId)
            if (finished) setOpen(true)
          }}
        />
      ) : null}
    </>
  )
}

function Entry({
  state,
  items,
  entryRef,
  open,
  onToggle,
  onDismiss,
}: {
  state: OnboardingState
  items: ChecklistItem[]
  entryRef: Ref<HTMLButtonElement>
  open: boolean
  onToggle(): void
  onDismiss(): void
}): ReactNode {
  const t = useTranslations('onboarding.checklist')
  const done = items.filter((item) => item.done).length

  if (state.dismissed) {
    return (
      <button
        ref={entryRef}
        type="button"
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={onToggle}
        className="flex w-full cursor-pointer items-center gap-2.5 rounded-medium border-0 bg-transparent px-2.5 py-2 text-left text-body-medium text-fg-muted text-weight-medium transition-colors duration-[var(--duration-fast)] hover:bg-hover hover:text-fg-default"
      >
        <IconHelp />
        {t('help')}
      </button>
    )
  }

  return (
    <div className="relative rounded-large border border-border-default bg-default">
      <button
        ref={entryRef}
        type="button"
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={onToggle}
        className="flex w-full cursor-pointer flex-col gap-2 rounded-large border-0 bg-transparent px-3 py-2.5 text-left transition-colors duration-[var(--duration-fast)] hover:bg-hover"
      >
        <span className="flex items-center gap-2 pr-6 text-body-medium text-fg-default text-weight-medium">
          <IconHelp />
          {t('title')}
        </span>
        <span className="text-body-small text-fg-muted">
          {t('progress', { done, total: items.length })}
        </span>
        <span
          aria-hidden="true"
          className="block h-1 w-full overflow-hidden rounded-full bg-neutral-muted"
        >
          <span
            className="block h-full rounded-full bg-[var(--borderColor-accent-emphasis)]"
            style={{ width: `${(done / items.length) * 100}%` }}
          />
        </span>
      </button>
      <button
        type="button"
        aria-label={t('hide')}
        title={t('hide')}
        onClick={onDismiss}
        className="absolute top-2 right-2 flex size-6 cursor-pointer items-center justify-center rounded-medium border-0 bg-transparent text-fg-muted hover:bg-hover hover:text-fg-default"
      >
        <IconClose size={16} />
      </button>
    </div>
  )
}

function ChecklistPanel({
  userId,
  state,
  items,
  anchor,
  onClose,
}: {
  userId: number
  state: OnboardingState
  items: ChecklistItem[]
  anchor: HTMLElement | null
  onClose(): void
}): ReactNode {
  const t = useTranslations('onboarding.checklist')
  const cardRef = useRef<HTMLDivElement | null>(null)
  const titleId = useId()
  const introId = useId()
  const done = items.filter((item) => item.done).length

  useEscape(onClose)
  useReturnFocus(() => anchor)
  usePointerOutside(() => [cardRef.current, anchor], onClose)

  useEffect(() => {
    cardRef.current?.querySelector<HTMLElement>('[data-checklist-first]')?.focus()
  }, [])

  return (
    <AnchoredCard
      anchor={anchor}
      align="end"
      cardRef={cardRef}
      labelledBy={titleId}
      describedBy={introId}
      className="flex w-[380px] flex-col"
    >
      <div className="flex items-start justify-between gap-3 border-border-muted border-b px-4 pt-4 pb-3">
        <div className="flex flex-col gap-1">
          <h2 id={titleId} className="m-0 text-title-small">
            {t('title')}
          </h2>
          <p id={introId} className="m-0 text-body-small text-fg-muted">
            {done === items.length ? t('allDone') : t('intro')}
          </p>
        </div>
        <Button
          variant="invisible"
          size="small"
          aria-label={t('close')}
          data-checklist-first=""
          onClick={onClose}
        >
          <IconClose size={16} />
        </Button>
      </div>
      <ul className="m-0 flex list-none flex-col gap-0.5 p-2">
        {items.map((item) => (
          <Item key={item.id} item={item} userId={userId} onNavigate={onClose} />
        ))}
      </ul>
      <div className="flex items-center justify-between gap-2 border-border-muted border-t px-4 py-3">
        <Button
          size="small"
          onClick={() => {
            onClose()
            restartTour(userId)
          }}
        >
          {t('tour')}
        </Button>
        <Button
          variant="invisible"
          size="small"
          onClick={() => setDismissed(userId, !state.dismissed)}
        >
          {state.dismissed ? t('show') : t('hide')}
        </Button>
      </div>
    </AnchoredCard>
  )
}

function Item({
  item,
  userId,
  onNavigate,
}: {
  item: ChecklistItem
  userId: number
  onNavigate(): void
}): ReactNode {
  const t = useTranslations('onboarding.checklist')
  return (
    <li className="flex gap-3 rounded-medium px-2 py-2.5">
      <span
        className={cn('mt-0.5 shrink-0', item.done ? 'text-fg-success' : 'text-fg-subtle')}
        role="img"
        aria-label={item.done ? t('done') : t('notDone')}
      >
        {item.done ? <IconCircleCheck size={16} /> : <IconCircle size={16} />}
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <Link
          href={item.href}
          onClick={onNavigate}
          className={cn(
            'text-body-medium text-weight-medium',
            item.done && 'text-fg-muted line-through',
          )}
        >
          {t(`items.${item.id}.title`)}
        </Link>
        <p className="m-0 text-body-small text-fg-muted">{t(`items.${item.id}.body`)}</p>
        {item.manual ? (
          <button
            type="button"
            aria-pressed={item.done}
            onClick={() => toggleTick(userId, item.id)}
            className="mt-1 w-fit cursor-pointer rounded-medium border-0 bg-transparent p-0 text-body-small text-fg-accent hover:underline"
          >
            {item.done ? t('markUndone') : t('markDone')}
          </button>
        ) : null}
      </div>
    </li>
  )
}
