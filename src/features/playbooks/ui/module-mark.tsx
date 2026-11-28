import type { ReactNode } from 'react'
import {
  IconAssert,
  IconClock,
  IconCloudDownload,
  IconFileText,
  IconFolder,
  IconGroup,
  IconLineInFile,
  IconPackage,
  IconPower,
  IconSliders,
  IconSquareTerminal,
  IconTemplate,
  IconTerminal,
  IconUserRound,
} from '@/shared/ui/icon'
import type { StepPayloadJson } from '../api/types'

type Module = StepPayloadJson['module']

const MODULE_STYLE: Record<Module, { color: string; icon: ReactNode }> = {
  package: { color: 'var(--module-package)', icon: <IconPackage /> },
  directory: { color: 'var(--module-directory)', icon: <IconFolder /> },
  command: { color: 'var(--module-command)', icon: <IconTerminal /> },
  raw_shell: { color: 'var(--module-raw-shell)', icon: <IconSquareTerminal /> },
  file: { color: 'var(--module-file)', icon: <IconFileText /> },
  line_in_file: { color: 'var(--module-line)', icon: <IconLineInFile /> },
  service: { color: 'var(--module-service)', icon: <IconPower /> },
  user: { color: 'var(--module-user)', icon: <IconUserRound /> },
  download: { color: 'var(--module-download)', icon: <IconCloudDownload /> },
  sysctl: { color: 'var(--module-sysctl)', icon: <IconSliders /> },
  template: { color: 'var(--module-template)', icon: <IconTemplate /> },
  group: { color: 'var(--module-group)', icon: <IconGroup /> },
  assert: { color: 'var(--module-assert)', icon: <IconAssert /> },
  cron: { color: 'var(--module-cron)', icon: <IconClock /> },
}

export function moduleColor(module: Module): string {
  return MODULE_STYLE[module].color
}

export function ModuleMark({ module }: { module: Module }): ReactNode {
  const style = MODULE_STYLE[module]
  return (
    <span
      aria-hidden="true"
      className="relative inline-flex size-8 shrink-0 items-center justify-center rounded-medium"
      style={{ color: style.color }}
    >
      <span className="absolute inset-0 rounded-medium bg-current opacity-12" />
      <span className="absolute inset-0 rounded-medium border border-current opacity-25" />
      <span className="relative inline-flex">{style.icon}</span>
    </span>
  )
}
