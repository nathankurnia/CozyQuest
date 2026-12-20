import { Music } from 'lucide-react'
import type { Metadata } from 'next'
import { FocusCard } from '@/components/focus/focus-card'
import { PageHeader } from '@/components/planner/page-header'
import { SpotifyLibrary } from '@/components/spotify/spotify-library'

export const metadata: Metadata = { title: 'Music' }

export default function MusicPage() {
  return (
    <>
      <PageHeader icon={Music} title="Music" description="Your Spotify songs, close to your plans." />
      <div className="flex flex-col gap-3.5">
        <FocusCard />
        <SpotifyLibrary />
      </div>
    </>
  )
}
