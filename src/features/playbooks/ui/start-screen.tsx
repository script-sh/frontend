'use client'

import { useTranslations } from 'next-intl'
import { type ReactNode, useRef, useState } from 'react'
import { cn } from '@/shared/lib/cn'
import { Button } from '@/shared/ui/button'
import { ChatComposer, ChatSendButton } from '@/shared/ui/chat-composer'
import { IconArrowRight, IconDownload, IconFork, IconPencil, IconSparkles } from '@/shared/ui/icon'
import type { OsTargetValue } from '../api/types'
import { OS_TARGETS } from '../model/os-target'
import type { EditorState } from '../model/step-draft'
import { TEMPLATE_CATEGORIES, type TemplateCategory, templatesIn } from '../model/template-catalog'
import type { TemplateId } from '../model/templates'
import { TargetChips } from './os-target-field'
import { TemplateCard } from './template-tile'
import { useImportFile } from './use-import-file'

export const START_PROMPT_LIMIT = 3500

const EXAMPLES = ['proxy', 'docker', 'postgres', 'hardening'] as const

export type StartScreenProps = {
  describable: boolean
  onDescribe(text: string, targets: OsTargetValue[]): void
  onBrowse(category: TemplateCategory | null, selected: TemplateId | null): void
  onBlank(): void
  onFork(): void
  onImport(state: EditorState): void
}

export function StartScreen({
  describable,
  onDescribe,
  onBrowse,
  onBlank,
  onFork,
  onImport,
}: StartScreenProps): ReactNode {
  const t = useTranslations('playbooks.start')
  const templatesCopy = useTranslations('playbooks.templates')
  const importer = useImportFile(onImport)

  return (
    <div className="flex flex-col gap-12">
      <header className="flex flex-col items-center gap-3 pt-6 text-center">
        <h1 className="m-0 text-title-page">{t('title')}</h1>
        <p className="m-0 max-w-xl text-body-large text-fg-muted">
          {describable ? t('subtitle') : t('subtitleNoAi')}
        </p>
      </header>

      {describable ? <DescribeBox onDescribe={onDescribe} /> : null}

      <ReadySetups
        onBrowse={onBrowse}
        title={describable ? t('orReady') : templatesCopy('title')}
      />

      <footer className="flex flex-wrap items-center justify-center gap-1 border-border-muted border-t pt-6">
        <span className="mr-2 text-body-small text-fg-muted">{t('otherWays')}</span>
        <Button size="small" variant="invisible" leadingIcon={<IconPencil />} onClick={onBlank}>
          {t('blank')}
        </Button>
        <Button
          size="small"
          variant="invisible"
          leadingIcon={<IconDownload />}
          onClick={importer.open}
        >
          {t('importJson')}
        </Button>
        <Button size="small" variant="invisible" leadingIcon={<IconFork />} onClick={onFork}>
          {t('fork')}
        </Button>
        {importer.input}
      </footer>
      {importer.error}
    </div>
  )
}

function DescribeBox({
  onDescribe,
}: {
  onDescribe(text: string, targets: OsTargetValue[]): void
}): ReactNode {
  const t = useTranslations('playbooks.start')
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const [text, setText] = useState('')
  const [targets, setTargets] = useState<OsTargetValue[]>([...OS_TARGETS])
  const trimmed = text.trim()
  const canSend = trimmed.length > 0 && targets.length > 0

  const send = (): void => {
    if (canSend) onDescribe(trimmed, targets)
  }

  return (
    <section aria-label={t('describe')} className="mx-auto flex w-full max-w-3xl flex-col gap-3">
      <ChatComposer
        inputRef={inputRef}
        label={t('promptLabel')}
        placeholder={t('promptPlaceholder')}
        value={text}
        maxLength={START_PROMPT_LIMIT}
        onChange={setText}
        onSend={send}
        controls={<TargetChips value={targets} label={t('targetsLabel')} onChange={setTargets} />}
      >
        <ChatSendButton label={t('send')} enabled={canSend} onSend={send} />
      </ChatComposer>
      <div className="flex flex-wrap items-center justify-center gap-2">
        <span className="inline-flex items-center gap-1 text-body-small text-fg-muted">
          <IconSparkles />
          {t('tryLabel')}
        </span>
        {EXAMPLES.map((example) => (
          <button
            key={example}
            type="button"
            onClick={() => {
              setText(t(`examples.${example}`))
              inputRef.current?.focus()
            }}
            className="rounded-full border border-border-default bg-default px-3 py-1 text-body-small text-fg-default transition-colors duration-[var(--duration-fast)] hover:border-[var(--borderColor-accent-emphasis)] hover:text-fg-accent"
          >
            {t(`examples.${example}`)}
          </button>
        ))}
      </div>
    </section>
  )
}

function ReadySetups({
  title,
  onBrowse,
}: {
  title: string
  onBrowse(category: TemplateCategory | null, selected: TemplateId | null): void
}): ReactNode {
  const t = useTranslations('playbooks.templates')
  const [category, setCategory] = useState<TemplateCategory | null>(null)
  const shown = templatesIn(category).slice(0, 6)
  const tabs: Array<TemplateCategory | null> = [null, ...TEMPLATE_CATEGORIES]

  return (
    <section aria-labelledby="ready-setups" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h2 id="ready-setups" className="m-0 text-title-medium">
          {title}
        </h2>
        <Button size="small" variant="invisible" onClick={() => onBrowse(category, null)}>
          {t('all')}
          <IconArrowRight />
        </Button>
      </div>
      <div role="tablist" aria-label={t('categoriesLabel')} className="flex flex-wrap gap-1">
        {tabs.map((tab) => (
          <button
            key={tab ?? 'popular'}
            type="button"
            role="tab"
            aria-selected={tab === category}
            onClick={() => setCategory(tab)}
            className={cn(
              'rounded-full px-3 py-1 text-body-small text-weight-medium transition-colors duration-[var(--duration-fast)]',
              tab === category
                ? 'bg-[var(--button-primary-bgColor-rest)] text-[var(--button-primary-fgColor)]'
                : 'text-fg-muted hover:bg-neutral-muted hover:text-fg-default',
            )}
          >
            {t(`categories.${tab ?? 'popular'}`)}
          </button>
        ))}
      </div>
      <ul
        key={category ?? 'popular'}
        className="pop-list m-0 grid list-none grid-cols-1 gap-3 p-0 sm:grid-cols-2 lg:grid-cols-3"
      >
        {shown.map((template) => (
          <li key={template.id} className="flex">
            <TemplateCard
              template={template}
              title={t(`items.${template.id}.title`)}
              description={t(`items.${template.id}.description`)}
              onSelect={() => onBrowse(category, template.id)}
            />
          </li>
        ))}
      </ul>
    </section>
  )
}
