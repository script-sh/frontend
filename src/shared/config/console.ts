import { env } from './env'

export const consolePaths = {
  newOrganization: '/new-organization',
} as const

export type ConsolePath = (typeof consolePaths)[keyof typeof consolePaths]

export const consoleEnabled = env.consoleUrl !== null
