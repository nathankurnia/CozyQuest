import type { Metadata } from 'next'
import { SpotifyCallback } from '@/components/spotify/spotify-callback'

export const metadata: Metadata = { title: 'Connecting Spotify' }

export default function SpotifyCallbackPage() {
  return <SpotifyCallback />
}
