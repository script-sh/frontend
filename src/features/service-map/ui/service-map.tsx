'use client'

import { useTranslations } from 'next-intl'
import { type ReactNode, useMemo, useState } from 'react'
import { useCurrentWorkspace } from '@/features/workspaces'
import { routes } from '@/shared/config/routes'
import { useRouter } from '@/shared/i18n/navigation'
import { ApiError } from '@/shared/lib/http/api-error'
import { Button } from '@/shared/ui/button'
import { Flash } from '@/shared/ui/flash'
import { Skeleton } from '@/shared/ui/skeleton'
import type { Topology, TopologyEdge, TopologyNode } from '../api/topology'
import { layoutGraph, type Placed } from '../model/layout'
import { useRefreshTopology, useTopology } from '../model/use-topology'

const WIDTH = 1000
const HEIGHT = 620
const MACHINE_RADIUS = 24
const BOX = { width: 120, height: 34 }

function fillOf(node: TopologyNode): string {
  if (node.kind !== 'machine') return 'var(--bgColor-muted)'
  if (node.online === false) return 'var(--bgColor-neutral-muted)'
  if (node.score === null) return 'var(--bgColor-muted)'
  if (node.score >= 80) return 'var(--fgColor-success)'
  if (node.score >= 60) return 'var(--fgColor-attention)'
  return 'var(--fgColor-danger)'
}

function widthOf(count: number): number {
  return 1 + Math.min(5, Math.log10(count + 1) * 2)
}

function trimmed(from: Placed, to: Placed, gap: number): { x: number; y: number } {
  const dx = to.x - from.x
  const dy = to.y - from.y
  const length = Math.hypot(dx, dy) || 1
  return { x: to.x - (dx / length) * gap, y: to.y - (dy / length) * gap }
}

function gapOf(node: TopologyNode): number {
  return node.kind === 'machine' ? MACHINE_RADIUS + 4 : BOX.width / 2 - 8
}

function Arrow(): ReactNode {
  return (
    <defs>
      <marker
        id="service-map-arrow"
        viewBox="0 0 10 10"
        refX="8"
        refY="5"
        markerWidth="6"
        markerHeight="6"
        orient="auto-start-reverse"
      >
        <path d="M 0 0 L 10 5 L 0 10 z" style={{ fill: 'var(--fgColor-muted)' }} />
      </marker>
    </defs>
  )
}

function Edges({
  edges,
  nodes,
  placed,
  active,
}: {
  edges: readonly TopologyEdge[]
  nodes: ReadonlyMap<string, TopologyNode>
  placed: ReadonlyMap<string, Placed>
  active: string | null
}): ReactNode {
  return (
    <g>
      {edges.map((edge) => {
        const from = placed.get(edge.source)
        const to = placed.get(edge.target)
        const source = nodes.get(edge.source)
        const target = nodes.get(edge.target)
        if (!from || !to || !source || !target) return null
        const end = trimmed(from, to, gapOf(target))
        const start = trimmed(to, from, gapOf(source))
        const involved = active === null || edge.source === active || edge.target === active
        return (
          <g
            key={`${edge.source}>${edge.target}:${edge.port}`}
            style={{ opacity: involved ? 1 : 0.12 }}
          >
            <line
              x1={start.x}
              y1={start.y}
              x2={end.x}
              y2={end.y}
              strokeWidth={widthOf(edge.count)}
              markerEnd="url(#service-map-arrow)"
              style={{ stroke: 'var(--fgColor-muted)' }}
            />
            <text
              x={(start.x + end.x) / 2}
              y={(start.y + end.y) / 2 - 5}
              textAnchor="middle"
              fontSize={11}
              strokeWidth={3}
              style={{
                fill: 'var(--fgColor-default)',
                stroke: 'var(--bgColor-default)',
                paintOrder: 'stroke',
              }}
            >
              :{edge.port}
            </text>
          </g>
        )
      })}
    </g>
  )
}

function Nodes({
  nodes,
  placed,
  active,
  linked,
  onHover,
  onOpen,
}: {
  nodes: readonly TopologyNode[]
  placed: ReadonlyMap<string, Placed>
  active: string | null
  linked: ReadonlySet<string>
  onHover(id: string | null): void
  onOpen(machineId: string): void
}): ReactNode {
  const t = useTranslations('serviceMap')
  return (
    <g>
      {nodes.map((node) => {
        const at = placed.get(node.id)
        if (!at) return null
        const dimmed = active !== null && !linked.has(node.id)
        const common = {
          opacity: dimmed ? 0.25 : 1,
          onMouseEnter: () => onHover(node.id),
          onMouseLeave: () => onHover(null),
        }
        if (node.kind !== 'machine' || node.machine_id === null) {
          return (
            <g key={node.id} {...common}>
              <rect
                x={at.x - BOX.width / 2}
                y={at.y - BOX.height / 2}
                width={BOX.width}
                height={BOX.height}
                rx={8}
                strokeDasharray={node.kind === 'internal' ? '4 3' : undefined}
                style={{ fill: fillOf(node), stroke: 'var(--borderColor-default)' }}
              />
              <text
                x={at.x}
                y={at.y + 4}
                textAnchor="middle"
                fontSize={11}
                style={{ fill: 'var(--fgColor-muted)' }}
              >
                {node.label}
              </text>
            </g>
          )
        }
        const machineId = node.machine_id
        return (
          <a
            key={node.id}
            href={routes.fleetMachine(machineId)}
            aria-label={t('open', { name: node.label })}
            className="cursor-pointer outline-none focus-visible:[&>circle]:stroke-[var(--focus-outlineColor)]"
            onFocus={() => onHover(node.id)}
            onBlur={() => onHover(null)}
            onClick={(event) => {
              event.preventDefault()
              onOpen(machineId)
            }}
            {...common}
          >
            <circle
              cx={at.x}
              cy={at.y}
              r={MACHINE_RADIUS}
              strokeWidth={2}
              strokeDasharray={node.online === false ? '4 3' : undefined}
              style={{ fill: fillOf(node), stroke: 'var(--borderColor-default)' }}
            />
            <text
              x={at.x}
              y={at.y + 4}
              textAnchor="middle"
              fontSize={11}
              fontWeight={600}
              style={{ fill: 'var(--fgColor-onEmphasis)', pointerEvents: 'none' }}
            >
              {node.score ?? '–'}
            </text>
            <text
              x={at.x}
              y={at.y + MACHINE_RADIUS + 15}
              textAnchor="middle"
              fontSize={12}
              strokeWidth={3}
              style={{
                fill: 'var(--fgColor-default)',
                stroke: 'var(--bgColor-default)',
                paintOrder: 'stroke',
                pointerEvents: 'none',
              }}
            >
              {node.label}
            </text>
          </a>
        )
      })}
    </g>
  )
}

function Legend(): ReactNode {
  const t = useTranslations('serviceMap.legend')
  const items = [
    ['good', 'var(--fgColor-success)'],
    ['warn', 'var(--fgColor-attention)'],
    ['bad', 'var(--fgColor-danger)'],
    ['none', 'var(--bgColor-muted)'],
    ['offline', 'var(--bgColor-neutral-muted)'],
  ] as const
  return (
    <ul className="m-0 flex list-none flex-wrap gap-4 p-0 text-body-small text-fg-muted">
      {items.map(([key, colour]) => (
        <li key={key} className="flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className="inline-block size-3 rounded-full border border-default"
            style={{ background: colour }}
          />
          {t(key)}
        </li>
      ))}
    </ul>
  )
}

function Graph({ topology }: { topology: Topology }): ReactNode {
  const router = useRouter()
  const [active, setActive] = useState<string | null>(null)
  const placed = useMemo(
    () =>
      layoutGraph(
        topology.nodes.map((node) => node.id),
        topology.edges,
        WIDTH,
        HEIGHT,
      ),
    [topology],
  )
  const byId = useMemo(() => new Map(topology.nodes.map((node) => [node.id, node])), [topology])
  const linked = useMemo(() => {
    const ids = new Set<string>()
    if (active === null) return ids
    ids.add(active)
    for (const edge of topology.edges) {
      if (edge.source === active) ids.add(edge.target)
      if (edge.target === active) ids.add(edge.source)
    }
    return ids
  }, [active, topology])
  return (
    <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} className="w-full" role="img" aria-label="service map">
      <Arrow />
      <Edges edges={topology.edges} nodes={byId} placed={placed} active={active} />
      <Nodes
        nodes={topology.nodes}
        placed={placed}
        active={active}
        linked={linked}
        onHover={setActive}
        onOpen={(machineId) => router.push(routes.fleetMachine(machineId))}
      />
    </svg>
  )
}

export function ServiceMap(): ReactNode {
  const t = useTranslations('serviceMap')
  const workspaceId = useCurrentWorkspace().current?.id ?? null
  const topology = useTopology(workspaceId)
  const refresh = useRefreshTopology(workspaceId)
  const data = topology.data
  const failure = refresh.error
  const noAgent =
    failure instanceof ApiError &&
    (failure.code === 'no_machines' || failure.code === 'agent_too_old')
  return (
    <div className="mx-auto flex w-full max-w-[var(--container-lg)] flex-col gap-5 px-4 py-8 md:px-10 md:py-12">
      <header className="flex flex-col gap-1.5">
        <h1 className="m-0 text-title-page">{t('title')}</h1>
        <p className="m-0 max-w-2xl text-body-medium text-fg-muted">{t('lead')}</p>
      </header>
      <div className="flex flex-wrap items-center gap-3">
        <Button
          type="button"
          onClick={() => refresh.mutate()}
          disabled={refresh.isPending || workspaceId === null}
        >
          {refresh.isPending ? t('refreshing') : t('refresh')}
        </Button>
        {data === undefined ? null : (
          <span className="text-body-small text-fg-muted">
            {t('observed', { observed: data.observed, total: data.total })}
          </span>
        )}
      </div>
      {refresh.isSuccess ? (
        <Flash tone="success">{t('requested', { count: refresh.data.requested })}</Flash>
      ) : null}
      {refresh.isError ? (
        <Flash tone="danger">{noAgent ? t('noAgent') : t('refreshFailed')}</Flash>
      ) : null}
      {topology.isError ? <Flash tone="danger">{t('failed')}</Flash> : null}
      {data === undefined && !topology.isError ? <Skeleton className="h-[420px] w-full" /> : null}
      {data !== undefined && data.observed === 0 ? <Flash tone="info">{t('empty')}</Flash> : null}
      {data !== undefined && data.nodes.length > 0 ? (
        <div className="flex flex-col gap-3 rounded-lg border border-default bg-default p-3">
          <Graph topology={data} />
          <Legend />
        </div>
      ) : null}
    </div>
  )
}
