import '@/app/globals.css'
import type { Metadata } from 'next'
import { Geist, Geist_Mono } from 'next/font/google'
import { NextIntlClientProvider } from 'next-intl'
import { getLocale, getMessages, getTranslations } from 'next-intl/server'
import type { ReactNode } from 'react'
import { SessionBoundary } from '@/features/session'
import { Providers } from '@/shared/providers/providers'
import { THEME_INIT_SCRIPT } from '@/shared/providers/theme-init'

const geistSans = Geist({ subsets: ['latin', 'cyrillic'], variable: '--font-geist-sans' })
const geistMono = Geist_Mono({ subsets: ['latin', 'cyrillic'], variable: '--font-geist-mono' })

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('common')
  return {
    title: t('appName'),
    icons: {
      icon: [
        { url: '/api/logo/light', media: '(prefers-color-scheme: light)', type: 'image/png' },
        { url: '/api/logo/dark', media: '(prefers-color-scheme: dark)', type: 'image/png' },
      ],
      apple: { url: '/api/logo/light', type: 'image/png' },
    },
  }
}

export default async function RootLayout({ children }: { children: ReactNode }) {
  const locale = await getLocale()
  const messages = await getMessages()

  return (
    <html
      lang={locale}
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body>
        <NextIntlClientProvider messages={messages}>
          <Providers>
            <SessionBoundary />
            {children}
          </Providers>
        </NextIntlClientProvider>
      </body>
    </html>
  )
}
