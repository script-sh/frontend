'use client'

import { useQuery } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { type ReactNode, useCallback, useEffect, useRef, useState } from 'react'
import { useWorkspaceScope } from '@/features/workspaces'
import { routes } from '@/shared/config/routes'
import { notFound, useRouter } from '@/shared/i18n/navigation'
import { translateKey } from '@/shared/i18n/translate-key'
import { offerAssistantStart } from '@/shared/lib/assistant-handoff'
import { cn } from '@/shared/lib/cn'
import { Button } from '@/shared/ui/button'
import { Flash } from '@/shared/ui/flash'
import { IconChevronLeft } from '@/shared/ui/icon'
import { Link } from '@/shared/ui/link'
import { Skeleton } from '@/shared/ui/skeleton'
import { describeStep } from '../model/describe-step'
import { firstErroredStepIndex, indexStepIssues } from '../model/playbook-error'
import { duplicateOf } from '../model/playbook-export'
import { playbookQueryOptions } from '../model/queries'
import type { TemplateCategory } from '../model/template-catalog'
import { isEmptyDraft, type TemplateId, templateEditorState } from '../model/templates'
import { useGeneration } from '../model/use-generation'
import { usePlaybookDraft } from '../model/use-playbook-draft'
import { usePlaybookEditor } from '../model/use-playbook-editor'
import { AddStepMenu } from './add-step-menu'
import { CheckPanel } from './check-panel'
import { EditorToolbar } from './editor-toolbar'
import { ForkPanel } from './fork-panel'
import { GeneratePanel } from './generate-panel'
import { TargetsField } from './os-target-field'
import { QuickAddLine } from './quick-add-line'
import { SetAsideBanner } from './set-aside-banner'
import { StaleDraftDialog } from './stale-draft-dialog'
import { StartScreen } from './start-screen'
import { StepList } from './step-list'
import { stepDomId } from './step-row'
import { TemplateGallery } from './template-gallery'
import { TitleField } from './title-field'

const SKELETON_BLOCKS = [1, 2, 3]

type StartView =
  | { kind: 'gallery'; category: TemplateCategory | null; selected: TemplateId | null }
  | { kind: 'blank' }
  | { kind: 'fork' }

export function PlaybookEditorSkeleton(): ReactNode {
  return (
    <div className="flex flex-col gap-4">
      <Skeleton height={40} radius="medium" />
      {SKELETON_BLOCKS.map((block) => (
        <Skeleton key={block} height={140} radius="medium" />
      ))}
    </div>
  )
}

export type PlaybookEditorProps = {
  mode: 'create' | 'edit'
  playbookId?: string
  seedFrom?: string | undefined
}

export function PlaybookEditor({ mode, playbookId, seedFrom }: PlaybookEditorProps): ReactNode {
  const t = useTranslations()
  const router = useRouter()
  const editorCopy = useTranslations('playbooks.editor')
  const draftCopy = useTranslations('playbooks.draft')
  const publishCopy = useTranslations('playbooks.publish')

  const query = useQuery({
    ...playbookQueryOptions(playbookId ?? ''),
    enabled: mode === 'edit' && playbookId !== undefined,
  })

  const server = mode === 'edit' ? (query.data ?? null) : null
  const draft = usePlaybookDraft({ mode, playbookId: playbookId ?? null, server })
  const editor = usePlaybookEditor({ mode, playbookId: playbookId ?? null, draft })
  const scope = useWorkspaceScope()
  const generation = useGeneration({
    mode,
    draft,
    workspace: mode === 'edit' ? query.data?.workspace_id : scope,
  })
  const startCopy = useTranslations('playbooks.start')
  const [start, setStart] = useState<StartView | null>(null)
  const choosing = mode === 'create' && seedFrom === undefined && isEmptyDraft(draft.state)
  const startView = choosing && start?.kind !== 'blank' ? (start?.kind ?? 'chooser') : 'editor'
  const hasChosen = useRef(false)
  const choose = (next: StartView | null): void => {
    hasChosen.current = true
    setStart(next)
  }
  const focusStartContent = useCallback((node: HTMLDivElement | null) => {
    if (hasChosen.current) node?.focus()
  }, [])
  const shareCopy = useTranslations('playbooks.share')

  const source = useQuery({
    ...playbookQueryOptions(seedFrom ?? ''),
    enabled: mode === 'create' && seedFrom !== undefined,
  })
  const seeded = useRef(false)
  const sourcePlaybook = source.data
  const { dispatch, state: draftState, phase: draftPhase } = draft
  useEffect(() => {
    if (seeded.current || sourcePlaybook === undefined || draftPhase === 'loading') return
    if (!isEmptyDraft(draftState)) return
    seeded.current = true
    dispatch({
      type: 'replaceAll',
      state: duplicateOf(sourcePlaybook, shareCopy('copyTitle', { title: sourcePlaybook.title })),
    })
  }, [sourcePlaybook, draftState, draftPhase, dispatch, shareCopy])

  const [stepsAdded, setStepsAdded] = useState(0)
  const stepCount = draft.state.steps.length
  const issues = indexStepIssues(editor.errors.steps)
  const erroredStep = firstErroredStepIndex(editor.errors.steps)

  useEffect(() => {
    if (stepsAdded === 0) return
    queueMicrotask(() => {
      const row = document.getElementById(stepDomId(stepCount - 1))
      row?.querySelector<HTMLElement>('input, textarea, select')?.focus()
    })
  }, [stepsAdded, stepCount])

  useEffect(() => {
    if (erroredStep === null) return
    const node = document.getElementById(stepDomId(erroredStep))
    node?.scrollIntoView({ block: 'center' })
    node?.querySelector<HTMLElement>('input, textarea, select')?.focus()
  }, [erroredStep])

  if (mode === 'edit' && query.data === undefined) {
    const loadError = query.error
    if (loadError === null) return <PlaybookEditorSkeleton />
    if (loadError.status === 404) notFound()
    return (
      <ErrorPanel
        messageKey={loadError.status === 403 ? 'playbooks.errors.notYours' : 'errors.unknown'}
        onRetry={loadError.status === 403 ? null : () => void query.refetch()}
      />
    )
  }

  if (draft.phase === 'loading') return <PlaybookEditorSkeleton />

  if (editor.errors.panel !== null) {
    return (
      <ErrorPanel
        messageKey={
          editor.errors.panel === 'forbidden'
            ? 'playbooks.errors.notYours'
            : 'playbooks.errors.gone'
        }
        onRetry={null}
      />
    )
  }

  const lastRemoved = draft.lastRemoved

  return (
    <div className={cn('pb-20', startView === 'editor' && 'mx-auto max-w-[var(--container-md)]')}>
      {startView === 'editor' ? (
        <EditorToolbar
          actionable={startView === 'editor'}
          mode={mode}
          dirty={draft.dirty}
          canDiscard={draft.phase === 'dirty'}
          publishing={editor.publishing}
          checking={editor.checkState.status === 'checking'}
          onPublish={editor.publish}
          onCheck={editor.check}
          onDiscard={() => {
            if (mode === 'create') {
              generation.cancel()
              generation.newChat()
              setStart(null)
            }
            draft.discardChanges()
          }}
        />
      ) : null}

      <div className="flex flex-col gap-6 pt-6">
        {draft.storageAvailable ? null : (
          <Flash tone="warning">{editorCopy('storageUnavailable')}</Flash>
        )}
        {draft.storageRefusedWrite ? (
          <Flash tone="warning">{editorCopy('storageRefused')}</Flash>
        ) : null}

        {draft.setAside === null ? null : (
          <SetAsideBanner
            baseVersionNumber={draft.setAside.baseVersionNumber}
            currentVersionNumber={draft.baseVersionNumber}
            serverMoved={draft.serverMovedWhileDeferred}
            memoryOnly={draft.setAsideSlot === 'active'}
            confirmBeforeRestore={draft.dirty}
            onRestore={draft.restoreSetAside}
            onDiscard={draft.discardSetAside}
          />
        )}

        {editor.notice === null ? null : (
          <div aria-live="polite">
            <Flash tone={editor.notice.kind === 'published' ? 'success' : 'info'}>
              {editor.notice.kind === 'published'
                ? publishCopy('published', { number: editor.notice.versionNumber })
                : null}
              {editor.notice.kind === 'unchanged'
                ? publishCopy('unchanged', { current: draft.baseVersionNumber ?? '—' })
                : null}
              {editor.notice.kind === 'serverMoved' && draft.setAside === null
                ? draftCopy('serverMoved', { current: draft.baseVersionNumber ?? '—' })
                : null}
              {editor.notice.kind === 'published' && draft.setAside !== null ? (
                <p className="mt-1">{draftCopy('keptAfterPublish')}</p>
              ) : null}
            </Flash>
          </div>
        )}

        <CheckPanel state={editor.checkState} />

        {editor.errors.formKey === null ? null : (
          <Flash tone="danger">{translateKey(t, editor.errors.formKey)}</Flash>
        )}

        <div
          key={startView}
          ref={focusStartContent}
          tabIndex={-1}
          className="flex min-w-0 flex-col gap-6 outline-none"
        >
          {startView === 'fork' ? (
            <Button
              size="small"
              variant="invisible"
              className="-ml-2 self-start"
              leadingIcon={<IconChevronLeft />}
              onClick={() => {
                generation.cancel()
                generation.newChat()
                setStart(null)
              }}
            >
              {startCopy('back')}
            </Button>
          ) : null}

          {startView === 'chooser' ? (
            <StartScreen
              describable={generation.status?.available === true}
              onDescribe={(text, targets) => {
                offerAssistantStart({ text, targets })
                router.push(routes.assistantPlaybook())
              }}
              onBrowse={(category, selected) => choose({ kind: 'gallery', category, selected })}
              onBlank={() => choose({ kind: 'blank' })}
              onFork={() => choose({ kind: 'fork' })}
              onImport={(state) => draft.dispatch({ type: 'replaceAll', state })}
            />
          ) : null}

          {start?.kind === 'gallery' && startView === 'gallery' ? (
            <TemplateGallery
              initialCategory={start.category}
              initialSelected={start.selected}
              onBack={() => choose(null)}
              onPick={(template, title) =>
                draft.dispatch({ type: 'replaceAll', state: templateEditorState(template, title) })
              }
              onImport={(state) => draft.dispatch({ type: 'replaceAll', state })}
            />
          ) : null}

          {startView === 'fork' ? <ForkPanel source={null} /> : null}

          {startView === 'editor' ? (
            <>
              {mode === 'edit' || stepCount > 0 ? (
                <GeneratePanel generation={generation} revising={stepCount > 0} />
              ) : null}
              {mode === 'create' ? (
                <TitleField
                  value={draft.state.title}
                  error={fieldMessage(t, editor.errors.fields.title)}
                  onChange={(value) => draft.dispatch({ type: 'setTitle', value })}
                />
              ) : null}

              <TargetsField
                value={draft.state.targets}
                error={fieldMessage(t, editor.errors.fields.os_target)}
                onChange={(value) => draft.dispatch({ type: 'setTargets', value })}
              />

              <QuickAddLine onAdd={(step) => draft.dispatch({ type: 'quickAdd', step })} />

              {lastRemoved === null ? null : (
                <Flash tone="info">
                  <div className="flex flex-wrap items-center gap-3">
                    <span>
                      {editorCopy('removed', { summary: describeStep(lastRemoved.step) })}
                    </span>
                    <Button size="small" onClick={() => draft.dispatch({ type: 'undoRemove' })}>
                      {editorCopy('undo')}
                    </Button>
                  </div>
                </Flash>
              )}

              <StepList steps={draft.state.steps} issues={issues} dispatch={draft.dispatch} />

              <div>
                <AddStepMenu
                  onAdd={(module) => {
                    draft.dispatch({ type: 'addStep', module })
                    setStepsAdded((count) => count + 1)
                  }}
                />
              </div>
            </>
          ) : null}
        </div>
      </div>

      {draft.phase === 'stalePrompt' ? (
        <StaleDraftDialog
          baseVersionNumber={draft.staleBaseVersionNumber}
          currentVersionNumber={draft.baseVersionNumber}
          onRestore={draft.restoreStaleDraft}
          onKeep={draft.deferStaleDraft}
        />
      ) : null}
    </div>
  )
}

function fieldMessage(
  t: ReturnType<typeof useTranslations>,
  message: { messageKey: string | null; message: string | null } | null | undefined,
): string | undefined {
  if (message === null || message === undefined) return undefined
  if (message.messageKey !== null) return translateKey(t, message.messageKey)
  return message.message ?? undefined
}

function ErrorPanel({
  messageKey,
  onRetry,
}: {
  messageKey: string
  onRetry: (() => void) | null
}): ReactNode {
  const t = useTranslations()

  return (
    <div className="py-8">
      <Flash tone="danger">
        <div className="flex flex-col items-start gap-3">
          <span>{translateKey(t, messageKey)}</span>
          <div className="flex gap-2">
            {onRetry === null ? null : <Button onClick={onRetry}>{t('errors.tryAgain')}</Button>}
            <Link href={routes.home()}>{t('errors.goHome')}</Link>
          </div>
        </div>
      </Flash>
    </div>
  )
}
