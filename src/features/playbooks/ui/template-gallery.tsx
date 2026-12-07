'use client'

import { useTranslations } from 'next-intl'
import { type ChangeEvent, type ReactNode, useEffect, useRef, useState } from 'react'
import { cn } from '@/shared/lib/cn'
import { Button } from '@/shared/ui/button'
import { Flash } from '@/shared/ui/flash'
import { IconArrowRight, IconSearch, IconTemplate } from '@/shared/ui/icon'
import { Input } from '@/shared/ui/input'
import { importPlaybook } from '../model/playbook-export'
import type { EditorState } from '../model/step-draft'
import { PLAYBOOK_TEMPLATES, type PlaybookTemplate } from '../model/templates'
import { ModuleMark } from './module-mark'
import { OsMark } from './os-mark'

export function TemplateGallery({
  onPick,
  onImport,
}: {
  onPick(template: PlaybookTemplate, title: string): void
  onImport(state: EditorState): void
}): ReactNode {
  const t = useTranslations('playbooks.templates')
  const share = useTranslations('playbooks.share')
  const fileInput = useRef<HTMLInputElement>(null)
  const fileRead = useRef(0)
  const [importError, setImportError] = useState<'notJson' | 'notAPlaybook' | 'unreadable' | null>(
    null,
  )
  const [query, setQuery] = useState('')
  const search = query.trim().toLocaleLowerCase()
  const templates = PLAYBOOK_TEMPLATES.map((template) => ({
    template,
    title: t(`items.${template.id}.title`),
    description: t(`items.${template.id}.description`),
  })).filter(({ title, description }) =>
    `${title} ${description}`.toLocaleLowerCase().includes(search),
  )

  useEffect(
    () => () => {
      fileRead.current += 1
    },
    [],
  )

  const onFile = (event: ChangeEvent<HTMLInputElement>): void => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (file === undefined) return
    const read = ++fileRead.current
    setImportError(null)
    void file.text().then(
      (text) => {
        if (fileRead.current !== read) return
        const result = importPlaybook(text)
        if (result.ok) onImport(result.state)
        else setImportError(result.reason)
      },
      () => {
        if (fileRead.current === read) setImportError('unreadable')
      },
    )
  }

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h2 className="m-0 inline-flex items-center gap-2 text-title-small">
            <span className="text-fg-accent">
              <IconTemplate />
            </span>
            {t('title')}
          </h2>
          <p className="m-0 text-body-medium text-fg-muted">{t('subtitle')}</p>
        </div>
        <Button size="small" onClick={() => fileInput.current?.click()}>
          {share('import')}
        </Button>
        <input
          ref={fileInput}
          type="file"
          accept="application/json,.json"
          aria-label={share('import')}
          className="sr-only"
          tabIndex={-1}
          onChange={onFile}
        />
      </div>
      {importError === null ? null : (
        <Flash tone="danger">
          {importError === 'unreadable'
            ? share('importUnreadable')
            : importError === 'notJson'
              ? share('importNotJson')
              : share('importNotAPlaybook')}
        </Flash>
      )}
      <Input
        type="search"
        size="medium"
        aria-label={t('search')}
        placeholder={t('search')}
        leadingVisual={<IconSearch size={16} />}
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />
      {templates.length === 0 ? (
        <p role="status" className="m-0 text-body-small text-fg-muted">
          {t('noMatches')}
        </p>
      ) : (
        <ul className="m-0 grid list-none grid-cols-1 gap-3 p-0 sm:grid-cols-2">
          {templates.map(({ template, title, description }) => (
            <li key={template.id} className="flex">
              <button
                type="button"
                onClick={() => {
                  fileRead.current += 1
                  onPick(template, title)
                }}
                className={cn(
                  'group flex w-full flex-col gap-3 rounded-large border border-border-default bg-default p-4 text-left',
                  'shadow-[var(--shadow-resting-small)] transition-[border-color,box-shadow,transform] duration-[var(--duration-medium)] ease-[var(--easing)]',
                  'hover:-translate-y-0.5 hover:border-border-neutral-emphasis hover:shadow-[var(--shadow-floating-small)]',
                )}
              >
                <span className="flex flex-wrap items-center justify-between gap-2">
                  <OsMark targets={template.targets} />
                  <span className="inline-flex gap-1">
                    {[...new Set(template.payloads.map((payload) => payload.module))].map(
                      (module) => (
                        <ModuleMark key={module} module={module} />
                      ),
                    )}
                  </span>
                </span>
                <span className="flex flex-col gap-1">
                  <span className="text-title-small text-fg-default">{title}</span>
                  <span className="text-body-small text-fg-muted">{description}</span>
                </span>
                <span className="mt-auto inline-flex items-center gap-1 text-body-small text-fg-accent text-weight-medium">
                  {t('use')}
                  <span className="transition-transform duration-[var(--duration-medium)] group-hover:translate-x-0.5">
                    <IconArrowRight />
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
