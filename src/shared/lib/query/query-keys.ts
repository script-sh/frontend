export const queryKeys = {
  session: ['session'] as const,
  deviceSessions: ['device-sessions'] as const,
  publicProfile: (username: string) => ['public-profile', username] as const,
  playbooks: (page: number, q: string | undefined, tag: string | undefined) =>
    ['playbooks', page, q ?? null, tag ?? null] as const,
  tags: ['tags'] as const,
  overview: ['playbooks', 'overview'] as const,
  generation: ['generation'] as const,
  target: (versionId: string, target: string) => ['version-target', versionId, target] as const,
  runs: (playbookId: string) => ['playbook-runs', playbookId] as const,
  explanation: (versionId: string) => ['explanation', versionId] as const,
  accessTokens: ['access-tokens'] as const,
  playbookIpRules: (id: string) => ['playbook-ip-rules', id] as const,
  versionScript: (id: string) => ['version-script', id] as const,
  playbook: (id: string) => ['playbook', id] as const,
  playbookVersions: (id: string, page: number) => ['playbook-versions', id, page] as const,
  version: (id: string) => ['version', id] as const,
}
