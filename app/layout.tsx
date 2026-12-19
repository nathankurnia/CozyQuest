import type { Metadata, Viewport } from 'next'
import './globals.css'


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
    <html lang="en" className="bg-background">
      <body className="antialiased">
        {children}
      </body>
    </html>
  )
}
