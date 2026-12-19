'use client'

import { Music } from 'lucide-react'
import { PlannerCard } from '@/components/planner/planner-card'
import { Button } from '@/components/ui/button'
import { spotifyConfigured } from '@/lib/spotify'
import { useSpotify } from './use-spotify'

export function SpotifySettings() {
  const { state, error, connect, disconnect } = useSpotify()
  return (
    <PlannerCard title="Spotify" icon={Music} description="See and control what is playing. Controls need Spotify Premium.">
      {!spotifyConfigured && <p className="text-sm">Add a Spotify Client ID to enable the player (see README).</p>}
      {state && !state.connected && <Button onClick={connect}>Connect Spotify</Button>}
      {/* Also offered when the first load fails, so an account without access can be switched. */}
      {(state?.connected || (!state && error)) && (
        <Button variant="outline" onClick={disconnect}>Disconnect Spotify</Button>
      )}
      {error && <p role="alert" className="mt-2 text-sm text-destructive">{error}</p>}
    </PlannerCard>
  )
}
