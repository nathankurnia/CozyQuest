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
      { url: '/app-icon.svg', type: 'image/svg+xml' },
      { url: '/icon-192.png', sizes: '192x192', type: 'image/png' },
    ],
    apple: '/apple-icon.png',
  },
  // Added to the iPhone home screen from Safari, it opens full screen like an app.
  appleWebApp: { capable: true, title: 'CozyQuest', statusBarStyle: 'default' },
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
