'use client'

import { useTranslations } from 'next-intl'
import { type ChangeEvent, type ReactNode, useEffect, useRef, useState } from 'react'
import { Flash } from '@/shared/ui/flash'
import { importPlaybook } from '../model/playbook-export'
import type { EditorState } from '../model/step-draft'

type ImportError = 'notJson' | 'notAPlaybook' | 'unreadable'

export type ImportFile = {
  open(): void
  cancel(): void
  input: ReactNode
  error: ReactNode
}

export function useImportFile(onImport: (state: EditorState) => void): ImportFile {
  const share = useTranslations('playbooks.share')
  const fileInput = useRef<HTMLInputElement>(null)
  const fileRead = useRef(0)
  const [importError, setImportError] = useState<ImportError | null>(null)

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

  return {
    open: () => fileInput.current?.click(),
    cancel: () => {
      fileRead.current += 1
    },
    input: (
      <input
        ref={fileInput}
        type="file"
        accept="application/json,.json"
        aria-label={share('import')}
        className="sr-only"
        tabIndex={-1}
        onChange={onFile}
      />
    ),
    error:
      importError === null ? null : (
        <Flash tone="danger">
          {importError === 'unreadable'
            ? share('importUnreadable')
            : importError === 'notJson'
              ? share('importNotJson')
              : share('importNotAPlaybook')}
        </Flash>
      ),
  }
}
