export const queryKeys = {
  session: ['session'] as const,
  deviceSessions: ['device-sessions'] as const,
  publicProfile: (username: string) => ['public-profile', username] as const,
}
