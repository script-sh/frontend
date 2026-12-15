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
const MACHINE_RADIUS = 17
const BOX = { width: 92, height: 24 }
const LABELS_WHEN_FEW = 14

function fillOf(node: TopologyNode): string {
  if (node.kind !== 'machine') return 'var(--bgColor-muted)'
  if (node.online === false) return 'var(--bgColor-neutral-muted)'
  if (node.score === null) return 'var(--bgColor-muted)'
  if (node.score >= 80) return 'var(--fgColor-success)'
  if (node.score >= 60) return 'var(--fgColor-attention)'
  return 'var(--fgColor-danger)'
}

function widthOf(count: number): number {
  return 0.8 + Math.min(3, Math.log10(count + 1) * 1.4)
}

function trimmed(from: Placed, to: Placed, gap: number): { x: number; y: number } {
  const dx = to.x - from.x
  const dy = to.y - from.y
  const length = Math.hypot(dx, dy) || 1
  return { x: to.x - (dx / length) * gap, y: to.y - (dy / length) * gap }
}

function gapOf(node: TopologyNode): number {
  return node.kind === 'machine' ? MACHINE_RADIUS + 3 : BOX.height / 2 + 4
}

function Arrow(): ReactNode {
  return (
    <defs>
      <marker
        id="service-map-arrow"
        viewBox="0 0 10 10"
        refX="8"
        refY="5"
        markerWidth="7"
        markerHeight="7"
        markerUnits="userSpaceOnUse"
        orient="auto"
      >
        <path d="M 0 1 L 10 5 L 0 9 z" style={{ fill: 'var(--fgColor-muted)' }} />
      </marker>
    </defs>
  )
}

function curved(
  start: { x: number; y: number },
  end: { x: number; y: number },
  bend: number,
): { d: string; mid: { x: number; y: number } } {
  const dx = end.x - start.x
  const dy = end.y - start.y
  const length = Math.hypot(dx, dy) || 1
  const cx = (start.x + end.x) / 2 - (dy / length) * bend
  const cy = (start.y + end.y) / 2 + (dx / length) * bend
  return {
    d: `M ${start.x} ${start.y} Q ${cx} ${cy} ${end.x} ${end.y}`,
    mid: {
      x: 0.25 * start.x + 0.5 * cx + 0.25 * end.x,
      y: 0.25 * start.y + 0.5 * cy + 0.25 * end.y,
    },
  }
}

function bendOf(edges: readonly TopologyEdge[]): Map<TopologyEdge, number> {
  const seen = new Map<string, number>()
  const bends = new Map<TopologyEdge, number>()
  for (const edge of edges) {
    const pair = [edge.source, edge.target].sort().join('|')
    const index = seen.get(pair) ?? 0
    seen.set(pair, index + 1)
    const side = edge.source < edge.target ? 1 : -1
    bends.set(edge, side * (14 + index * 16))
  }
  return bends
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
  const bends = useMemo(() => bendOf(edges), [edges])
  const labelAll = edges.length <= LABELS_WHEN_FEW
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
        const touches = active !== null && (edge.source === active || edge.target === active)
        const dimmed = active !== null && !touches
        const shape = curved(start, end, bends.get(edge) ?? 14)
        return (
          <g
            key={`${edge.source}>${edge.target}:${edge.port}`}
            style={{ opacity: dimmed ? 0.08 : touches ? 1 : 0.55 }}
          >
            <path
              d={shape.d}
              fill="none"
              strokeWidth={widthOf(edge.count)}
              markerEnd="url(#service-map-arrow)"
              style={{ stroke: 'var(--fgColor-muted)' }}
            />
            {labelAll || touches ? (
              <text
                x={shape.mid.x}
                y={shape.mid.y + 3}
                textAnchor="middle"
                fontSize={9}
                strokeWidth={3}
                style={{
                  fill: 'var(--fgColor-default)',
                  stroke: 'var(--bgColor-default)',
                  paintOrder: 'stroke',
                }}
              >
                :{edge.port}
              </text>
            ) : null}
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
                rx={6}
                strokeDasharray={node.kind === 'internal' ? '4 3' : undefined}
                style={{ fill: fillOf(node), stroke: 'var(--borderColor-default)' }}
              />
              <text
                x={at.x}
                y={at.y + 3}
                textAnchor="middle"
                fontSize={9.5}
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
              y={at.y + 3}
              textAnchor="middle"
              fontSize={9}
              fontWeight={600}
              style={{ fill: 'var(--fgColor-onEmphasis)', pointerEvents: 'none' }}
            >
              {node.score ?? '–'}
            </text>
            <text
              x={at.x}
              y={at.y + MACHINE_RADIUS + 12}
              textAnchor="middle"
              fontSize={10}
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

function Graph({
  topology: full,
  linkedOnly,
}: {
  topology: Topology
  linkedOnly: boolean
}): ReactNode {
  const router = useRouter()
  const topology = useMemo(() => {
    if (!linkedOnly) return full
    const used = new Set(full.edges.flatMap((edge) => [edge.source, edge.target]))
    return { ...full, nodes: full.nodes.filter((node) => used.has(node.id)) }
  }, [full, linkedOnly])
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
  const [linkedOnly, setLinkedOnly] = useState(true)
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
        <label className="flex items-center gap-1.5 text-body-small text-fg-muted">
          <input
            type="checkbox"
            checked={linkedOnly}
            onChange={(event) => setLinkedOnly(event.target.checked)}
          />
          {t('linkedOnly')}
        </label>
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
          <Graph topology={data} linkedOnly={linkedOnly} />
          <Legend />
        </div>
      ) : null}
    </div>
  )
}
