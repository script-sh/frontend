'use client'

import { useTranslations } from 'next-intl'
import { type KeyboardEvent, type ReactNode, useState } from 'react'
import { routes } from '@/shared/config/routes'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { ConfirmDialog } from '@/shared/ui/confirm-dialog'
import { IconKebab } from '@/shared/ui/icon'
import { Input } from '@/shared/ui/input'
import { Link } from '@/shared/ui/link'
import { Menu, MenuContent, MenuItem, MenuTrigger } from '@/shared/ui/menu'

export type EditorToolbarProps = {
  mode: 'create' | 'edit'
  playbookId: string | null
  loadedTitle: string
  dirty: boolean
  canDiscard: boolean
  publishing: boolean
  renaming: boolean
  titleError?: string | undefined
  onPublish(): void
  onRename(title: string): void
  onDiscard(): void
}

export function EditorToolbar({
  mode,
  playbookId,
  loadedTitle,
  dirty,
  canDiscard,
  publishing,
  renaming,
  titleError,
  onPublish,
  onRename,
  onDiscard,
}: EditorToolbarProps): ReactNode {
  const t = useTranslations('playbooks.editor')
  const [draftTitle, setDraftTitle] = useState(loadedTitle)
  const [lastLoadedTitle, setLastLoadedTitle] = useState(loadedTitle)
  const [confirmingDiscard, setConfirmingDiscard] = useState(false)

  if (lastLoadedTitle !== loadedTitle) {
    setLastLoadedTitle(loadedTitle)
    setDraftTitle(loadedTitle)
  }

  const renamed = draftTitle !== loadedTitle

  const onTitleKeyDown = (event: KeyboardEvent<HTMLInputElement>): void => {
    if (event.key === 'Escape') setDraftTitle(loadedTitle)
  }

  return (
    <div className="sticky top-0 z-20 flex flex-wrap items-center gap-3 border-border-muted border-b bg-default py-3">
      {mode === 'edit' ? (
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <Input
            value={draftTitle}
            aria-label={t('titleLabel')}
            invalid={titleError !== undefined}
            autoComplete="off"
            onChange={(event) => setDraftTitle(event.target.value)}
            onKeyDown={onTitleKeyDown}
          />
          {renamed ? (
            <Button loading={renaming} onClick={() => onRename(draftTitle.trim())}>
              {t('rename')}
            </Button>
          ) : null}
        </div>
      ) : (
        <span className="flex-1 text-title-medium">{t('newTitle')}</span>
      )}

      {dirty ? <Badge tone="attention">{t('unsaved')}</Badge> : null}

      {canDiscard ? (
        <Button variant="invisible" onClick={() => setConfirmingDiscard(true)}>
          {t('discard')}
        </Button>
      ) : null}

      <Button variant="primary" loading={publishing} onClick={onPublish}>
        {publishing ? t('publishing') : t('publish')}
      </Button>

      {mode === 'edit' && playbookId !== null ? (
        <Menu>
          <MenuTrigger asChild>
            <Button variant="invisible" aria-label={t('moreActions')}>
              <IconKebab />
            </Button>
          </MenuTrigger>
          <MenuContent align="end">
            <MenuItem asChild>
              <Link href={routes.playbookVersions(playbookId)} variant="plain">
                {t('history')}
              </Link>
            </MenuItem>
          </MenuContent>
        </Menu>
      ) : null}

      {renamed ? (
        <p className="w-full text-body-small text-fg-muted">{t('renameIsSeparate')}</p>
      ) : null}

      <ConfirmDialog
        open={confirmingDiscard}
        onOpenChange={setConfirmingDiscard}
        title={t('discardConfirm.title')}
        description={t('discardConfirm.body')}
        confirmLabel={t('discardConfirm.confirm')}
        cancelLabel={t('discardConfirm.cancel')}
        tone="danger"
        onConfirm={() => {
          onDiscard()
          setConfirmingDiscard(false)
        }}
      />
    </div>
  )
}
