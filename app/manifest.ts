import type { MetadataRoute } from 'next'

// The Windows and iOS apps are a static export, which needs this route to be static.
export const dynamic = 'force-static'

// Lets phones install CozyQuest from the browser ("Add to Home Screen") and open it full screen.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'CozyQuest',
    short_name: 'CozyQuest',
    description: 'A calm, nature-inspired planner for classes, shifts, meetings and tasks.',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#efe7d3',
    theme_color: '#344F3E',
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  }
}
