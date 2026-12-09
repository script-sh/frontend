'use client'

import { type ReactNode, type RefObject, useLayoutEffect } from 'react'
import { cn } from '@/shared/lib/cn'
import { composerSize } from './chat-composer-size'
import { IconArrowUp } from './icon'
import { Spinner } from './spinner'

export const COMPOSER_ACTION_CLASS =
  'flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full border-0 transition-colors duration-[var(--duration-fast)] ease-[var(--easing)] aria-disabled:cursor-not-allowed'

export function ChatComposer({
  inputRef,
  label,
  placeholder,
  value,
  maxLength,
  onChange,
  onSend,
  controls,
  children,
}: {
  inputRef: RefObject<HTMLTextAreaElement | null>
  label: string
  placeholder: string
  value: string
  maxLength: number
  onChange(value: string): void
  onSend(): void
  controls?: ReactNode
  children: ReactNode
}): ReactNode {
  useLayoutEffect(() => {
    const box = inputRef.current
    if (box === null) return
    function resizeInput(node: HTMLTextAreaElement): void {
      node.style.height = 'auto'
      const size = composerSize(node.scrollHeight, window.innerHeight)
      node.style.height = value === '' ? '' : `${size.height}px`
      node.style.overflowY = value !== '' && size.scrolls ? 'auto' : 'hidden'
    }
    const onResize = () => resizeInput(box)
    onResize()
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [inputRef, value])

  return (
    <div
      className={cn(
        'flex gap-2 rounded-xlarge border border-border-default bg-control p-2 shadow-[var(--shadow-resting-medium)] transition-[border-color,box-shadow] duration-[var(--duration-fast)] ease-[var(--easing)] focus-within:border-[var(--borderColor-accent-emphasis)] focus-within:shadow-[0_0_0_3px_var(--focus-ringColor)]',
        controls === undefined ? 'items-end' : 'flex-col',
      )}
    >
      <textarea
        ref={inputRef}
        rows={1}
        aria-label={label}
        placeholder={placeholder}
        maxLength={maxLength}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing) return
          event.preventDefault()
          onSend()
        }}
        className={cn(
          'block min-w-0 resize-none border-0 bg-transparent px-2 py-1 text-body-medium text-fg-default placeholder:text-fg-subtle focus:outline-none focus-visible:border-transparent focus-visible:shadow-none!',
          controls === undefined ? 'flex-1 self-stretch' : 'min-h-8 w-full',
        )}
      />
      {controls === undefined ? (
        children
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex min-w-0 flex-wrap items-center gap-1">{controls}</div>
          <div className="ml-auto flex flex-wrap items-center justify-end gap-2">{children}</div>
        </div>
      )}
    </div>
  )
}

export function ChatSendButton({
  label,
  enabled,
  sending = false,
  onSend,
}: {
  label: string
  enabled: boolean
  sending?: boolean
  onSend(): void
}): ReactNode {
  return (
    <button
      type="button"
      aria-label={label}
      aria-disabled={!enabled}
      onClick={() => {
        if (enabled) onSend()
      }}
      className={cn(
        COMPOSER_ACTION_CLASS,
        enabled
          ? 'bg-[var(--button-primary-bgColor-rest)] text-[var(--button-primary-fgColor)] hover:bg-[var(--button-primary-bgColor-hover)]'
          : 'bg-[var(--control-bgColor-disabled)] text-fg-disabled',
      )}
    >
      {sending ? <Spinner /> : <IconArrowUp />}
    </button>
  )
}
