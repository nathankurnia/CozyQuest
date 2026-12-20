import type { Metadata, Viewport } from 'next'
import { Fredoka, Nunito } from 'next/font/google'
import './globals.css'

// Downloaded at build time and served by the app, so they also work offline.
const nunito = Nunito({ subsets: ['latin', 'latin-ext'], variable: '--font-nunito' })
const fredoka = Fredoka({ subsets: ['latin', 'latin-ext'], variable: '--font-fredoka' })

export const metadata: Metadata = {
  title: {
    default: 'CozyQuest — Your cozy planner',
    template: '%s · CozyQuest',
  },
  description:
    'A calm, nature-inspired planner for students and working professionals. Schedule classes, shifts, meetings, and tasks in one peaceful place.',
  icons: {
    icon: [
      { url: '/icon-light-32x32.png', media: '(prefers-color-scheme: light)' },
      { url: '/icon-dark-32x32.png', media: '(prefers-color-scheme: dark)' },
      { url: '/icon.svg', type: 'image/svg+xml' },
    ],
    apple: '/apple-icon.png',
  },
}

export const viewport: Viewport = {
  colorScheme: 'light',
  themeColor: '#344F3E',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" className={`bg-background ${nunito.variable} ${fredoka.variable}`}>
      <body className="antialiased">
        {children}
      </body>
    </html>
  )
}
