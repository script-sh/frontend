'use client'

import { useLocale, useTranslations } from 'next-intl'
import { type ReactNode, useState } from 'react'
import { translateKey } from '@/shared/i18n/translate-key'
import { errorCopyKey } from '@/shared/lib/errors/error-copy'
import { formatRelative } from '@/shared/lib/format/date'
import { ApiError } from '@/shared/lib/http/api-error'
import { normalizeThrown } from '@/shared/lib/http/normalize-error'
import { Button } from '@/shared/ui/button'
import { DataTable } from '@/shared/ui/chart/data-table'
import { Flash } from '@/shared/ui/flash'
import { Input } from '@/shared/ui/input'
import { Segmented } from '@/shared/ui/segmented'
import { Skeleton } from '@/shared/ui/skeleton'
import type { Inventory } from '../api/inventory'
import {
  filterRows,
  INVENTORY_TABS,
  type InventoryTab,
  ROWS_SHOWN,
  TABLE_COLUMNS,
  tableRows,
} from '../model/inventory-tables'
import { useMachineInventory, useRequestScan } from '../model/use-inventory'

const TAB_COUNT: Record<InventoryTab, keyof Inventory['counts']> = {
  packages: 'packages',
  python: 'python',
  node: 'node',
  containers: 'containers',
  images: 'images',
}

function Scanned({
  inventory,
  machineId,
  canScan,
}: {
  inventory: Inventory | null
  machineId: string
  canScan: boolean
}): ReactNode {
  const t = useTranslations('inventory')
  const locale = useLocale()
  const scan = useRequestScan(machineId)
  return (
    <div className="flex flex-wrap items-center gap-3">
      <p className="m-0 text-body-small text-fg-muted">
        {inventory === null
          ? t('never')
          : t('scanned', {
              time: formatRelative(inventory.scanned_at, locale),
              seconds: Math.max(1, Math.round(inventory.duration_ms / 1000)),
            })}
      </p>
      {canScan ? (
        <Button
          size="small"
          loading={scan.isPending}
          disabled={scan.isSuccess}
          onClick={() => scan.mutate()}
        >
          {scan.isSuccess ? t('rescanRequested') : t('rescan')}
        </Button>
      ) : null}
      {scan.isError ? (
        <span className="text-body-small text-fg-danger">{t('rescanFailed')}</span>
      ) : null}
    </div>
  )
}

function Tables({ inventory }: { inventory: Inventory }): ReactNode {
  const t = useTranslations('inventory')
  const root = useTranslations()
  const [tab, setTab] = useState<InventoryTab>('packages')
  const [text, setText] = useState('')
  const labels = {
    manual: t('packages.manual'),
    automatic: t('packages.automatic'),
    security: t('packages.security'),
    none: t('packages.noUpdate'),
  }
  const all = tableRows(inventory.sections, tab, labels)
  const rows = filterRows(all, text)
  const failed = inventory.errors[tab]

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-3">
        <Segmented<InventoryTab>
          label={t('sections.label')}
          value={tab}
          options={INVENTORY_TABS.map((value) => ({
            value,
            label: `${t(`sections.${value}`)} ${inventory.counts[TAB_COUNT[value]]}`,
          }))}
          onChange={setTab}
        />
        <Input
          size="medium"
          type="search"
          value={text}
          aria-label={t('filter')}
          placeholder={t('filter')}
          maxLength={100}
          onChange={(event) => setText(event.target.value)}
        />
      </div>
      {failed === undefined ? null : (
        <Flash tone="warning">
          {t('sectionFailed', { reason: translateKey(root, `inventory.errors.${failed}`) })}
        </Flash>
      )}
      {rows.length === 0 ? (
        <p className="m-0 text-body-medium text-fg-muted">
          {all.length === 0 ? t('sectionEmpty') : t('noMatch')}
        </p>
      ) : (
        <>
          <DataTable
            title={t(`sections.${tab}`)}
            columns={TABLE_COLUMNS[tab].map((column) =>
              translateKey(root, `inventory.columns.${column}`),
            )}
            rows={rows.slice(0, ROWS_SHOWN)}
          />
          <p className="m-0 text-body-small text-fg-muted">
            {rows.length > ROWS_SHOWN
              ? t('shownOf', { shown: ROWS_SHOWN, total: rows.length })
              : t('total', { count: rows.length })}
          </p>
        </>
      )}
    </div>
  )
}

export function MachineInventory({
  machineId,
  canScan,
}: {
  machineId: string
  canScan: boolean
}): ReactNode {
  const t = useTranslations('inventory')
  const root = useTranslations()
  const query = useMachineInventory(machineId)

  if (query.error !== null) {
    const error = ApiError.is(query.error) ? query.error : normalizeThrown(query.error)
    if (error.status === 404) {
      return (
        <div className="flex flex-col gap-3">
          <Flash tone="info">{t('none')}</Flash>
          <Scanned inventory={null} machineId={machineId} canScan={canScan} />
        </div>
      )
    }
    return <Flash tone="danger">{translateKey(root, errorCopyKey(error, 'generic'))}</Flash>
  }
  if (query.data === undefined) return <Skeleton height={240} radius="medium" />

  return (
    <div className="flex flex-col gap-4">
      <Scanned inventory={query.data} machineId={machineId} canScan={canScan} />
      {query.data.sections.reboot_required?.required === true ? (
        <Flash tone="warning">{t('rebootRequired')}</Flash>
      ) : null}
      <Tables inventory={query.data} />
    </div>
  )
}
