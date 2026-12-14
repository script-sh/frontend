'use client'

import { useQueryClient } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { type ReactNode, useState } from 'react'
import { type OsTargetValue, postPlaybook } from '@/features/playbooks'
import { routes } from '@/shared/config/routes'
import { useRouter } from '@/shared/i18n/navigation'
import { translateKey } from '@/shared/i18n/translate-key'
import { errorCopyKey } from '@/shared/lib/errors/error-copy'
import { ApiError } from '@/shared/lib/http/api-error'
import { normalizeThrown } from '@/shared/lib/http/normalize-error'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { Flash } from '@/shared/ui/flash'
import { Skeleton } from '@/shared/ui/skeleton'
import { Tag } from '@/shared/ui/tag'
import type { Recommendation, RecommendationDraft } from '../api/recommendations'
import {
  chosenKeys,
  chosenSaves,
  draftable,
  formatSize,
  groupItems,
  keyOf,
} from '../model/selection'
import {
  useDismissRecommendation,
  useMachineRecommendations,
  useRecommendationDraft,
} from '../model/use-recommendations'

const GROUP_PREVIEW = 5
const CONFIDENCE_TONE = { certain: 'success', likely: 'attention', possible: 'neutral' } as const

function EvidenceLine({ item }: { item: Recommendation }): ReactNode {
  const entries = Object.entries(item.evidence).filter(
    ([, value]) => typeof value === 'string' || typeof value === 'number',
  )
  if (entries.length === 0) return null
  return (
    <span className="flex flex-wrap gap-1">
      {entries.map(([key, value]) => (
        <Tag key={key} mono>
          {key}: {String(value)}
        </Tag>
      ))}
    </span>
  )
}

function Row({
  item,
  checked,
  canEdit,
  onToggle,
  onDismiss,
  dismissing,
}: {
  item: Recommendation
  checked: boolean
  canEdit: boolean
  onToggle(): void
  onDismiss(): void
  dismissing: boolean
}): ReactNode {
  const t = useTranslations('recommendations')
  const root = useTranslations()
  return (
    <li className="flex flex-wrap items-start gap-3 border-border-muted border-t py-2 first:border-t-0">
      <input
        type="checkbox"
        className="mt-1 size-4 accent-[var(--fgColor-default)]"
        aria-label={t('choose', { subject: item.subject })}
        checked={checked}
        disabled={!draftable(item) || !canEdit}
        onChange={onToggle}
      />
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-body-medium text-fg-default">{item.subject}</span>
          <Badge tone={CONFIDENCE_TONE[item.confidence]}>
            {t(`confidence.${item.confidence}`)}
          </Badge>
          {item.dismissed ? <Badge>{t('dismissed')}</Badge> : null}
          {item.saves_mb !== null && item.saves_mb > 0 ? (
            <span className="text-body-small text-fg-muted">
              {t('frees', { size: formatSize(item.saves_mb) })}
            </span>
          ) : null}
        </span>
        <span className="text-body-small text-fg-muted">
          {translateKey(root, `recommendations.rules.${item.rule}`)}
          {item.step === null ? ` · ${t('advice')}` : ''}
        </span>
        <EvidenceLine item={item} />
      </div>
      {canEdit && !item.dismissed ? (
        <Button size="small" loading={dismissing} onClick={onDismiss}>
          {t('dismiss')}
        </Button>
      ) : null}
    </li>
  )
}

function DraftPreview({
  draft,
  workspaceId,
}: {
  draft: RecommendationDraft
  workspaceId: string
}): ReactNode {
  const t = useTranslations('recommendations')
  const root = useTranslations()
  const router = useRouter()
  const client = useQueryClient()
  const [creating, setCreating] = useState(false)
  const [failure, setFailure] = useState<string | null>(null)

  const create = async (): Promise<void> => {
    setCreating(true)
    setFailure(null)
    try {
      const created = await postPlaybook({
        title: draft.title,
        targets: draft.targets as OsTargetValue[],
        steps: draft.steps.map((step) => ({ payload: step.payload as never })),
        workspace_id: workspaceId,
      })
      void client.invalidateQueries({ queryKey: ['playbooks'] })
      router.push(routes.playbook(created.id))
    } catch (thrown) {
      const error = ApiError.is(thrown) ? thrown : normalizeThrown(thrown)
      setFailure(translateKey(root, errorCopyKey(error, 'generic')))
      setCreating(false)
    }
  }

  return (
    <div className="flex flex-col gap-2 rounded-large border border-border-default p-3">
      <p className="m-0 text-body-medium text-fg-default text-weight-medium">{draft.title}</p>
      <ul className="m-0 flex list-none flex-col gap-1 p-0 font-mono text-body-small">
        {draft.notes.map((note) => (
          <li key={note}>{note}</li>
        ))}
      </ul>
      {draft.ok ? (
        <Flash tone="success">{t('draftOk', { targets: draft.targets.join(', ') })}</Flash>
      ) : (
        <Flash tone="warning">
          {t('draftFindings')}
          <ul className="m-0 mt-1 list-none p-0">
            {draft.findings.map((finding) => (
              <li key={`${finding.field}:${finding.code}`}>{finding.message}</li>
            ))}
          </ul>
        </Flash>
      )}
      {failure === null ? null : <Flash tone="danger">{failure}</Flash>}
      <div>
        <Button variant="primary" loading={creating} disabled={!draft.ok} onClick={create}>
          {t('createPlaybook')}
        </Button>
      </div>
    </div>
  )
}

export function MachineRecommendations({
  machineId,
  workspaceId,
  canEdit,
}: {
  machineId: string
  workspaceId: string
  canEdit: boolean
}): ReactNode {
  const t = useTranslations('recommendations')
  const root = useTranslations()
  const [showDismissed, setShowDismissed] = useState(false)
  const [chosen, setChosen] = useState<ReadonlySet<string>>(new Set())
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(new Set())
  const query = useMachineRecommendations(machineId, showDismissed)
  const dismiss = useDismissRecommendation(machineId)
  const draft = useRecommendationDraft(machineId)

  if (query.error !== null) {
    const error = ApiError.is(query.error) ? query.error : normalizeThrown(query.error)
    return <Flash tone="danger">{translateKey(root, errorCopyKey(error, 'generic'))}</Flash>
  }
  if (query.data === undefined) return <Skeleton height={240} radius="medium" />

  const items = query.data.items
  const keys = chosenKeys(items, chosen)
  const toggle = (item: Recommendation): void => {
    const next = new Set(chosen)
    const key = keyOf(item)
    if (next.has(key)) next.delete(key)
    else next.add(key)
    setChosen(next)
    draft.reset()
  }

  const toggleGroup = (rows: readonly Recommendation[]): void => {
    const next = new Set(chosen)
    const pickable = rows.filter(draftable)
    const all = pickable.every((item) => next.has(keyOf(item)))
    for (const item of pickable) {
      if (all) next.delete(keyOf(item))
      else next.add(keyOf(item))
    }
    setChosen(next)
    draft.reset()
  }
  const toggleExpanded = (group: string): void => {
    const next = new Set(expanded)
    if (next.has(group)) next.delete(group)
    else next.add(group)
    setExpanded(next)
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <p className="m-0 text-body-small text-fg-muted">
          {t('summary', { count: items.length, size: formatSize(query.data.saves_mb) })}
        </p>
        <label className="flex items-center gap-2 text-body-small text-fg-muted">
          <input
            type="checkbox"
            className="size-4 accent-[var(--fgColor-default)]"
            checked={showDismissed}
            onChange={(event) => setShowDismissed(event.target.checked)}
          />
          {t('showDismissed')}
        </label>
      </div>
      {items.length === 0 ? <Flash tone="success">{t('none')}</Flash> : null}
      {groupItems(items).map(({ group, items: groupRows }) => (
        <section key={group} className="flex flex-col gap-1">
          <div className="flex flex-wrap items-center gap-3">
            <h3 className="m-0 text-body-medium text-fg-default text-weight-medium">
              {t(`groups.${group}`)} <span className="text-fg-muted">{groupRows.length}</span>
            </h3>
            {canEdit && groupRows.some(draftable) ? (
              <button
                type="button"
                className="cursor-pointer border-0 bg-transparent p-0 text-body-small text-fg-accent"
                onClick={() => toggleGroup(groupRows)}
              >
                {groupRows.filter(draftable).every((item) => chosen.has(keyOf(item)))
                  ? t('clearGroup')
                  : t('selectGroup')}
              </button>
            ) : null}
          </div>
          <ul className="m-0 list-none p-0">
            {(expanded.has(group) ? groupRows : groupRows.slice(0, GROUP_PREVIEW)).map((item) => (
              <Row
                key={keyOf(item)}
                item={item}
                checked={chosen.has(keyOf(item))}
                canEdit={canEdit}
                onToggle={() => toggle(item)}
                onDismiss={() => dismiss.mutate({ rule: item.rule, subject: item.subject })}
                dismissing={dismiss.isPending && dismiss.variables?.subject === item.subject}
              />
            ))}
          </ul>
          {groupRows.length > GROUP_PREVIEW ? (
            <button
              type="button"
              className="w-fit cursor-pointer border-0 bg-transparent p-0 text-body-small text-fg-accent"
              onClick={() => toggleExpanded(group)}
            >
              {expanded.has(group) ? t('showFewer') : t('showAll', { count: groupRows.length })}
            </button>
          ) : null}
        </section>
      ))}
      {canEdit && keys.length > 0 ? (
        <div className="flex flex-wrap items-center gap-3">
          <Button loading={draft.isPending} onClick={() => draft.mutate(keys)}>
            {t('draft', { count: keys.length })}
          </Button>
          <span className="text-body-small text-fg-muted">
            {t('frees', { size: formatSize(chosenSaves(items, chosen)) })}
          </span>
        </div>
      ) : null}
      {draft.error === null ? null : (
        <Flash tone="danger">
          {translateKey(
            root,
            errorCopyKey(
              ApiError.is(draft.error) ? draft.error : normalizeThrown(draft.error),
              'generic',
            ),
          )}
        </Flash>
      )}
      {draft.data === undefined ? null : (
        <DraftPreview draft={draft.data} workspaceId={workspaceId} />
      )}
    </div>
  )
}
