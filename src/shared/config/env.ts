import { z } from 'zod'

const envSchema = z.object({
  NEXT_PUBLIC_API_URL: z
    .string()
    .url('NEXT_PUBLIC_API_URL must be an absolute URL')
    .refine((value) => !value.endsWith('/'), 'NEXT_PUBLIC_API_URL must not end with a slash'),
  NEXT_PUBLIC_MCP_URL: z
    .string()
    .url('NEXT_PUBLIC_MCP_URL must be an absolute URL')
    .refine((value) => !value.endsWith('/'), 'NEXT_PUBLIC_MCP_URL must not end with a slash')
    .optional(),
  NEXT_PUBLIC_CONSOLE_URL: z
    .string()
    .url('NEXT_PUBLIC_CONSOLE_URL must be an absolute URL')
    .refine((value) => !value.endsWith('/'), 'NEXT_PUBLIC_CONSOLE_URL must not end with a slash')
    .optional(),
})

const parsed = envSchema.parse({
  NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL,
  NEXT_PUBLIC_MCP_URL: process.env.NEXT_PUBLIC_MCP_URL || undefined,
  NEXT_PUBLIC_CONSOLE_URL: process.env.NEXT_PUBLIC_CONSOLE_URL || undefined,
})

export const env: {
  readonly apiUrl: string
  readonly apiBase: string
  readonly pullBase: string
  readonly mcpUrl: string | null
  readonly consoleUrl: string | null
} = {
  apiUrl: parsed.NEXT_PUBLIC_API_URL,
  apiBase: `${parsed.NEXT_PUBLIC_API_URL}/api/v1`,
  pullBase: `${parsed.NEXT_PUBLIC_API_URL}/pull`,
  mcpUrl: parsed.NEXT_PUBLIC_MCP_URL ?? null,
  consoleUrl: parsed.NEXT_PUBLIC_CONSOLE_URL ?? null,
}
