import 'server-only'
import { z } from 'zod'

const serverEnvSchema = z.object({
  GCS_LOGO_BUCKET: z.string().min(1),
  GCS_LOGO_OBJECT_LIGHT: z.string().min(1),
  GCS_LOGO_OBJECT_DARK: z.string().min(1),
})

const parsed = serverEnvSchema.parse({
  GCS_LOGO_BUCKET: process.env.GCS_LOGO_BUCKET,
  GCS_LOGO_OBJECT_LIGHT: process.env.GCS_LOGO_OBJECT_LIGHT,
  GCS_LOGO_OBJECT_DARK: process.env.GCS_LOGO_OBJECT_DARK,
})

export const serverEnv: {
  readonly logoBucket: string
  readonly logoObject: Readonly<Record<'light' | 'dark', string>>
} = {
  logoBucket: parsed.GCS_LOGO_BUCKET,
  logoObject: {
    light: parsed.GCS_LOGO_OBJECT_LIGHT,
    dark: parsed.GCS_LOGO_OBJECT_DARK,
  },
}
