'use client'

import { useTranslations } from 'next-intl'
import { type ChangeEvent, type ReactNode, useRef, useState } from 'react'
import { cn } from '@/shared/lib/cn'
import { Button } from '@/shared/ui/button'
import { Flash } from '@/shared/ui/flash'
import { IconArrowRight, IconSparkles } from '@/shared/ui/icon'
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
  const [importError, setImportError] = useState<'notJson' | 'notAPlaybook' | null>(null)

  const onFile = (event: ChangeEvent<HTMLInputElement>): void => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (file === undefined) return
    void file.text().then((text) => {
      const result = importPlaybook(text)
      if (result.ok) {
        setImportError(null)
        onImport(result.state)
      } else {
        setImportError(result.reason)
      }
    })
  }

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h2 className="m-0 inline-flex items-center gap-2 text-title-small">
            <span className="text-fg-accent">
              <IconSparkles />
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
          {importError === 'notJson' ? share('importNotJson') : share('importNotAPlaybook')}
        </Flash>
      )}
      <ul className="m-0 grid list-none grid-cols-1 gap-3 p-0 sm:grid-cols-2 lg:grid-cols-3">
        {PLAYBOOK_TEMPLATES.map((template) => {
          const title = t(`items.${template.id}.title`)
          return (
            <li key={template.id} className="flex">
              <button
                type="button"
                onClick={() => onPick(template, title)}
                className={cn(
                  'group flex w-full flex-col gap-3 rounded-large border border-border-default bg-default p-4 text-left',
                  'shadow-[var(--shadow-resting-small)] transition-[border-color,box-shadow,transform] duration-[var(--duration-medium)] ease-[var(--easing)]',
                  'hover:-translate-y-0.5 hover:border-border-neutral-emphasis hover:shadow-[var(--shadow-floating-small)]',
                )}
              >
                <span className="flex items-center justify-between gap-2">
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
                  <span className="text-body-small text-fg-muted">
                    {t(`items.${template.id}.description`)}
                  </span>
                </span>
                <span className="mt-auto inline-flex items-center gap-1 text-body-small text-fg-accent text-weight-medium">
                  {t('use')}
                  <span className="transition-transform duration-[var(--duration-medium)] group-hover:translate-x-0.5">
                    <IconArrowRight />
                  </span>
                </span>
              </button>
            </li>
          )
        })}
      </ul>
      <p className="m-0 text-center text-body-small text-fg-subtle">{t('blank')}</p>
    </section>
  )
}
