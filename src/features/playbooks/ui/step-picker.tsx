'use client'

import { useTranslations } from 'next-intl'
import { type KeyboardEvent, type ReactNode, useEffect, useId, useRef, useState } from 'react'
import { cn } from '@/shared/lib/cn'
import { Button } from '@/shared/ui/button'
import { IconPlus, IconSearch } from '@/shared/ui/icon'
import { parseQuickAdd } from '../model/quick-add'
import { STEP_MODULES, type StepDraft, type StepModule } from '../model/step-draft'
import { ModuleMark } from './module-mark'

export type StepPickerProps = {
  onAdd(module: StepModule): void
  onQuickAdd(step: StepDraft): void
}

type Option =
  | { kind: 'quick'; step: StepDraft; line: string }
  | { kind: 'module'; module: StepModule }

function useOptions(query: string): Option[] {
  const t = useTranslations('playbooks.editor')
  const trimmed = query.trim()
  const parsed = parseQuickAdd(trimmed)
  const quick: Option[] =
    parsed.kind === 'step' ? [{ kind: 'quick', step: parsed.step, line: trimmed }] : []
  const search = trimmed.toLocaleLowerCase()
  const firstWord = search.split(/\s+/)[0] ?? ''
  const modules: Option[] = STEP_MODULES.filter((module) => {
    if (search === '') return true
    const text =
      `${module} ${t(`addStepMenu.${module}`)} ${t(`stepHints.${module}`)}`.toLocaleLowerCase()
    return text.includes(search) || module === firstWord
  }).map((module) => ({ kind: 'module', module }))
  return [...quick, ...modules]
}

function PickerBody({
  onPick,
  autoFocus,
  columns,
}: {
  onPick(option: Option): void
  autoFocus: boolean
  columns: 1 | 2
}): ReactNode {
  const t = useTranslations('playbooks.editor')
  const hintId = useId()
  const input = useRef<HTMLInputElement>(null)
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const options = useOptions(query)
  const current = Math.min(active, Math.max(options.length - 1, 0))

  useEffect(() => {
    if (autoFocus) input.current?.focus()
  }, [autoFocus])

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>): void => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      const step = event.key === 'ArrowDown' ? 1 : -1
      setActive((current + step + options.length) % Math.max(options.length, 1))
    } else if (event.key === 'Enter') {
      event.preventDefault()
      const option = options[current]
      if (option !== undefined) onPick(option)
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-2 rounded-medium border border-border-default bg-[var(--control-bgColor-rest)] px-3 focus-within:border-[var(--borderColor-accent-emphasis)]">
        <span className="text-fg-subtle">
          <IconSearch />
        </span>
        <input
          ref={input}
          type="search"
          aria-label={t('pickerSearch')}
          aria-describedby={hintId}
          placeholder={t('pickerPlaceholder')}
          autoComplete="off"
          spellCheck={false}
          value={query}
          onChange={(event) => {
            setQuery(event.target.value)
            setActive(0)
          }}
          onKeyDown={onKeyDown}
          className="h-9 min-w-0 flex-1 border-0 bg-transparent text-body-medium text-fg-default placeholder:text-fg-subtle focus:outline-none focus-visible:shadow-none!"
        />
      </div>
      {options.length === 0 ? (
        <p role="status" className="m-0 px-2 py-3 text-body-small text-fg-muted">
          {t('pickerNoMatch')}
        </p>
      ) : (
        <ul
          aria-label={t('addStep')}
          className={cn(
            'm-0 grid list-none gap-0.5 p-0',
            columns === 2 ? 'grid-cols-2' : 'max-h-[min(360px,45vh)] grid-cols-1 overflow-y-auto',
          )}
        >
          {options.map((option, index) => (
            <li key={option.kind === 'quick' ? 'quick' : option.module}>
              <button
                type="button"
                data-active={index === current || undefined}
                onMouseEnter={() => setActive(index)}
                onFocus={() => setActive(index)}
                onClick={() => onPick(option)}
                className="flex w-full items-start gap-3 rounded-medium px-2.5 py-2 text-left data-[active]:bg-neutral-muted"
              >
                {option.kind === 'quick' ? (
                  <>
                    <ModuleMark module={option.step.payload.module} />
                    <span className="flex min-w-0 flex-col">
                      <span className="text-body-medium text-fg-default">
                        {t('quickAddOption')}
                      </span>
                      <code className="truncate font-mono text-body-small text-fg-muted">
                        {option.line}
                      </code>
                    </span>
                  </>
                ) : (
                  <>
                    <ModuleMark module={option.module} />
                    <span className="flex min-w-0 flex-col">
                      <span className="text-body-medium text-fg-default">
                        {t(`addStepMenu.${option.module}`)}
                      </span>
                      <span className="text-body-small text-fg-muted">
                        {t(`stepHints.${option.module}`)}
                      </span>
                    </span>
                  </>
                )}
              </button>
            </li>
          ))}
        </ul>
      )}
      <p id={hintId} className="m-0 px-1 text-body-small text-fg-subtle">
        {t('pickerTip')}
      </p>
    </div>
  )
}

function choose(option: Option, props: StepPickerProps): void {
  if (option.kind === 'quick') props.onQuickAdd(option.step)
  else props.onAdd(option.module)
}

export function StepPickerGrid(props: StepPickerProps): ReactNode {
  return <PickerBody columns={2} autoFocus={false} onPick={(option) => choose(option, props)} />
}

export function StepPickerButton(props: StepPickerProps): ReactNode {
  const t = useTranslations('playbooks.editor')
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const onKey = (event: globalThis.KeyboardEvent): void => {
      if (event.key === 'Escape' && open) {
        setOpen(false)
        trigger.current?.focus()
        return
      }
      if (event.key !== '/' || open) return
      const target = event.target
      if (
        target instanceof HTMLElement &&
        (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))
      ) {
        return
      }
      event.preventDefault()
      setOpen(true)
    }
    const onPointer = (event: PointerEvent): void => {
      if (open && event.target instanceof Node && !root.current?.contains(event.target))
        setOpen(false)
    }
    document.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', onPointer)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('pointerdown', onPointer)
    }
  }, [open])

  return (
    <div ref={root} className="relative">
      <Button
        ref={trigger}
        variant="invisible"
        className="w-full justify-start"
        leadingIcon={<IconPlus />}
        aria-expanded={open}
        aria-keyshortcuts="/"
        onClick={() => setOpen((value) => !value)}
      >
        {t('addStep')}
        <kbd className="ml-auto rounded-small border border-border-default px-1.5 font-mono text-body-small text-fg-subtle">
          /
        </kbd>
      </Button>
      {open ? (
        <div className="popover-in absolute top-full left-0 z-30 mt-1 w-[380px] rounded-large border border-border-default bg-default p-2 shadow-[var(--shadow-floating-small)]">
          <PickerBody
            columns={1}
            autoFocus
            onPick={(option) => {
              setOpen(false)
              choose(option, props)
            }}
          />
        </div>
      ) : null}
    </div>
  )
}
