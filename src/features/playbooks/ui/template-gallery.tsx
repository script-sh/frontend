'use client'

import { useTranslations } from 'next-intl'
import { type ReactNode, useState } from 'react'
import { cn } from '@/shared/lib/cn'
import { Button } from '@/shared/ui/button'
import { IconChevronLeft, IconDownload, IconSearch } from '@/shared/ui/icon'
import { Input } from '@/shared/ui/input'
import type { EditorState } from '../model/step-draft'
import {
  requiredVariables,
  TEMPLATE_CATEGORIES,
  TEMPLATE_CATEGORY,
  type TemplateCategory,
  templateSteps,
} from '../model/template-catalog'
import { PLAYBOOK_TEMPLATES, type PlaybookTemplate, type TemplateId } from '../model/templates'
import { ModuleMark } from './module-mark'
import { StepSentenceText } from './read-only-step'
import { CategoryIcon, TemplateCard, TemplateFacts } from './template-tile'
import { useImportFile } from './use-import-file'

export type TemplateGalleryProps = {
  initialCategory?: TemplateCategory | null
  initialSelected?: TemplateId | null
  onBack(): void
  onPick(template: PlaybookTemplate, title: string): void
  onImport(state: EditorState): void
}

export function TemplateGallery({
  initialCategory = null,
  initialSelected = null,
  onBack,
  onPick,
  onImport,
}: TemplateGalleryProps): ReactNode {
  const t = useTranslations('playbooks.templates')
  const startCopy = useTranslations('playbooks.start')
  const importer = useImportFile(onImport)
  const [category, setCategory] = useState<TemplateCategory | null>(initialCategory)
  const [query, setQuery] = useState('')
  const [selectedId, setSelectedId] = useState<TemplateId | null>(initialSelected)
  const search = query.trim().toLocaleLowerCase()

  const described = PLAYBOOK_TEMPLATES.map((template) => ({
    template,
    title: t(`items.${template.id}.title`),
    description: t(`items.${template.id}.description`),
  }))
  const matching = described.filter(({ title, description, template }) =>
    `${title} ${description} ${t(`categories.${TEMPLATE_CATEGORY[template.id]}`)}`
      .toLocaleLowerCase()
      .includes(search),
  )
  const shown = matching.filter(
    ({ template }) => category === null || TEMPLATE_CATEGORY[template.id] === category,
  )
  const selected = shown.find(({ template }) => template.id === selectedId) ?? shown[0] ?? null

  const pick = (entry: { template: PlaybookTemplate; title: string }): void => {
    importer.cancel()
    onPick(entry.template, entry.title)
  }

  const count = (value: TemplateCategory | null): number =>
    matching.filter(({ template }) => value === null || TEMPLATE_CATEGORY[template.id] === value)
      .length

  return (
    <section aria-labelledby="gallery-title" className="flex flex-col gap-5">
      <div className="flex flex-col gap-3">
        <Button
          size="small"
          variant="invisible"
          className="-ml-2 self-start"
          leadingIcon={<IconChevronLeft />}
          onClick={onBack}
        >
          {startCopy('back')}
        </Button>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-col gap-1">
            <h1 id="gallery-title" className="m-0 text-title-page">
              {t('title')}
            </h1>
            <p className="m-0 text-body-medium text-fg-muted">{t('subtitle')}</p>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-72">
              <Input
                type="search"
                size="medium"
                aria-label={t('search')}
                placeholder={t('search')}
                leadingVisual={<IconSearch size={16} />}
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
            </div>
            <Button leadingIcon={<IconDownload />} onClick={importer.open}>
              {startCopy('importJson')}
            </Button>
            {importer.input}
          </div>
        </div>
        {importer.error}
      </div>

      <div className="grid grid-cols-[180px_minmax(0,1fr)_340px] items-start gap-6">
        <nav aria-label={t('categoriesLabel')} className="sticky top-6 flex flex-col gap-0.5">
          {[null, ...TEMPLATE_CATEGORIES].map((value) => (
            <button
              key={value ?? 'all'}
              type="button"
              aria-current={value === category ? 'true' : undefined}
              onClick={() => setCategory(value)}
              className={cn(
                'flex items-center justify-between gap-2 rounded-medium px-3 py-1.5 text-left text-body-medium transition-colors duration-[var(--duration-fast)]',
                value === category
                  ? 'bg-neutral-muted text-fg-default text-weight-medium'
                  : 'text-fg-muted hover:bg-neutral-muted hover:text-fg-default',
              )}
            >
              {t(`categories.${value ?? 'all'}`)}
              <span className="text-body-small text-fg-subtle tabular-nums">{count(value)}</span>
            </button>
          ))}
        </nav>

        {shown.length === 0 ? (
          <p role="status" className="m-0 py-10 text-center text-body-medium text-fg-muted">
            {t('noMatches')}
          </p>
        ) : (
          <ul
            key={`${category ?? 'all'}:${search}`}
            className="pop-list m-0 grid list-none grid-cols-1 gap-3 p-0 xl:grid-cols-2"
          >
            {shown.map((entry) => (
              <li key={entry.template.id} className="flex">
                <TemplateCard
                  template={entry.template}
                  title={entry.title}
                  description={entry.description}
                  selected={entry.template.id === selected?.template.id}
                  onSelect={() => setSelectedId(entry.template.id)}
                  onUse={() => pick(entry)}
                />
              </li>
            ))}
          </ul>
        )}

        {selected === null ? (
          <div />
        ) : (
          <TemplatePreview
            key={selected.template.id}
            template={selected.template}
            title={selected.title}
            description={selected.description}
            onUse={() => pick(selected)}
          />
        )}
      </div>
    </section>
  )
}

function TemplatePreview({
  template,
  title,
  description,
  onUse,
}: {
  template: PlaybookTemplate
  title: string
  description: string
  onUse(): void
}): ReactNode {
  const t = useTranslations('playbooks.templates')
  const variables = requiredVariables(template)
  const steps = templateSteps(template)

  return (
    <aside
      aria-label={t('previewLabel', { title })}
      className="preview-in sticky top-6 flex max-h-[calc(100dvh_-_3rem)] flex-col overflow-hidden rounded-large border border-border-default bg-default shadow-[var(--shadow-resting-medium)]"
    >
      <div className="flex flex-col gap-3 border-border-muted border-b p-5">
        <div className="flex items-center gap-3">
          <CategoryIcon category={TEMPLATE_CATEGORY[template.id]} size="large" />
          <h2 className="m-0 text-title-small">{title}</h2>
        </div>
        <p className="m-0 text-body-small text-fg-muted">{description}</p>
        <TemplateFacts template={template} />
      </div>
      <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto p-5">
        <div className="flex flex-col gap-2">
          <h3 className="m-0 text-body-small text-fg-muted text-weight-medium uppercase tracking-wide">
            {t('whatItDoes')}
          </h3>
          <ol className="m-0 flex list-none flex-col gap-2 p-0">
            {steps.map((step) => (
              <li key={step.hash_id} className="flex items-start gap-2 text-body-small">
                <ModuleMark module={step.payload.module} />
                <span className="min-w-0 break-words pt-0.5">
                  <StepSentenceText step={step} />
                </span>
              </li>
            ))}
          </ol>
        </div>
        {variables.length === 0 ? null : (
          <div className="flex flex-col gap-2">
            <h3 className="m-0 text-body-small text-fg-muted text-weight-medium uppercase tracking-wide">
              {t('variablesTitle')}
            </h3>
            <p className="m-0 text-body-small text-fg-muted">{t('variablesHint')}</p>
            <ul className="m-0 flex list-none flex-wrap gap-1.5 p-0">
              {variables.map((name) => (
                <li key={name}>
                  <code className="rounded-small bg-neutral-muted px-1.5 py-0.5 font-mono text-body-small">
                    {name}
                  </code>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
      <div className="border-border-muted border-t p-4">
        <Button variant="primary" className="w-full justify-center" onClick={onUse}>
          {t('use')}
        </Button>
      </div>
    </aside>
  )
}
