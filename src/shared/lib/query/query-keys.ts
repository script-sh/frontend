export const queryKeys = {
  session: ['session'] as const,
  deviceSessions: ['device-sessions'] as const,
  publicProfile: (username: string) => ['public-profile', username] as const,
  playbooks: (page: number) => ['playbooks', page] as const,
  playbook: (id: string) => ['playbook', id] as const,
  playbookVersions: (id: string, page: number) => ['playbook-versions', id, page] as const,
  version: (id: string) => ['version', id] as const,
}
