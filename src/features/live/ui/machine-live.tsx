'use client'

import { useTranslations } from 'next-intl'
import { type ReactNode, useState } from 'react'
import { useLive } from '../model/use-live'
import { LivePanels } from './live-panels'
import { LiveToggle } from './live-toggle'

export function MachineLive({ machineId }: { machineId: string }): ReactNode {
  const t = useTranslations('live')
  const [on, setOn] = useState(false)
  const { status, samples } = useLive(machineId, on)
  return (
    <section className="flex flex-col gap-3" aria-label={t('title')}>
      <LiveToggle on={on} status={status} onToggle={() => setOn((current) => !current)} />
      {on ? <LivePanels samples={samples} /> : null}
    </section>
  )
}
