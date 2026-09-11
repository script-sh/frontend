import 'server-only'
import { Storage } from '@google-cloud/storage'
import { serverEnv } from '@/shared/config/server-env'

export type LogoVariant = 'light' | 'dark'

export type LogoObject = { body: Buffer; contentType: string; etag: string }

const storage = new Storage()

export function isLogoVariant(value: string): value is LogoVariant {
  return value === 'light' || value === 'dark'
}

export async function readLogoObject(variant: LogoVariant): Promise<LogoObject> {
  const file = storage.bucket(serverEnv.logoBucket).file(serverEnv.logoObject[variant])
  const [metadata] = await file.getMetadata()
  const [body] = await file.download()

  return {
    body,
    contentType: metadata.contentType ?? 'application/octet-stream',
    etag: metadata.etag ?? metadata.generation?.toString() ?? variant,
  }
}
