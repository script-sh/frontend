'use client'

import { useTranslations } from 'next-intl'
import { type KeyboardEvent, type ReactNode, useState } from 'react'
import { translateKey } from '@/shared/i18n/translate-key'
import { errorCopyKey } from '@/shared/lib/errors/error-copy'
import { Button } from '@/shared/ui/button'
import { Field } from '@/shared/ui/field'
import { IconClose } from '@/shared/ui/icon'
import { Input } from '@/shared/ui/input'
import { exceedsTagLimit, isValidTag, mergeTags, splitTagInput } from '../model/tag-input'
import { usePlaybookTags } from '../model/use-playbook-tags'

export type TagsSectionProps = { playbookId: string; savedTags: readonly string[] }

function sameTags(left: readonly string[], right: readonly string[]): boolean {
  return left.length === right.length && left.every((tag, index) => tag === right[index])
}

export function TagsSection({ playbookId, savedTags }: TagsSectionProps): ReactNode {
  const t = useTranslations('playbooks.settings.tags')
  const root = useTranslations()
  const mutation = usePlaybookTags(playbookId)
  const [tags, setTags] = useState<string[]>([...savedTags])
  const [typed, setTyped] = useState('')
  const [problem, setProblem] = useState<string | null>(null)

  const commitTyped = (): string[] | null => {
    const incoming = splitTagInput(typed)
    if (incoming.length === 0) return tags
    const invalid = incoming.find((tag) => !isValidTag(tag))
    if (invalid !== undefined) {
      setProblem(t('invalid', { tag: invalid }))
      return null
    }
    const merged = mergeTags(tags, incoming)
    if (exceedsTagLimit(merged)) {
      setProblem(t('tooMany'))
      return null
    }
    setProblem(null)
    setTyped('')
    setTags(merged)
    return merged
  }

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>): void => {
    if (event.key === 'Enter' || event.key === ',') {
      event.preventDefault()
      commitTyped()
    }
    if (event.key === 'Backspace' && typed === '' && tags.length > 0) {
      setTags(tags.slice(0, -1))
    }
  }

  const save = (): void => {
    const next = commitTyped()
    if (next !== null) mutation.save(next)
  }

  const serverError =
    mutation.error === null
      ? undefined
      : translateKey(root, errorCopyKey(mutation.error, 'generic'))
  const dirty = !sameTags(tags, savedTags) || typed.trim() !== ''

  return (
    <section className="flex flex-col gap-4 rounded-large border border-border-default bg-default p-5 shadow-[var(--shadow-resting-medium)] sm:p-6">
      <h2 className="m-0 text-title-small">{t('section')}</h2>
      <ul className="m-0 flex list-none flex-wrap gap-2 p-0" aria-label={t('section')}>
        {tags.length === 0 ? (
          <li className="text-body-small text-fg-subtle">{t('empty')}</li>
        ) : (
          tags.map((tag) => (
            <li
              key={tag}
              className="inline-flex items-center gap-1 rounded-full border border-[var(--borderColor-accent-muted)] bg-accent-muted py-0.5 pr-1 pl-2.5 font-mono text-body-small text-fg-accent"
            >
              {tag}
              <button
                type="button"
                aria-label={t('remove', { tag })}
                onClick={() => setTags(tags.filter((kept) => kept !== tag))}
                className="inline-flex size-5 items-center justify-center rounded-full hover:bg-hover"
              >
                <IconClose />
              </button>
            </li>
          ))
        )}
      </ul>
      <Field label={t('field')} description={t('hint')} error={problem ?? serverError}>
        <Input
          value={typed}
          placeholder={t('placeholder')}
          autoComplete="off"
          invalid={problem !== null}
          onChange={(event) => setTyped(event.target.value)}
          onKeyDown={onKeyDown}
          onBlur={() => {
            if (typed.trim() !== '') commitTyped()
          }}
        />
      </Field>
      {dirty ? (
        <div>
          <Button loading={mutation.saving} onClick={save}>
            {t('save')}
          </Button>
        </div>
      ) : null}
    </section>
  )
}
