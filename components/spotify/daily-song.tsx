'use client'

import { Play, X } from 'lucide-react'
import { usePlanner } from '@/components/planner/planner-provider'
import { Button } from '@/components/ui/button'
import { Artwork } from './song-list'
import { useSpotify } from './use-spotify'

/** One song kept with a day's goals and notes. */
export function DailySong({ date }: { date: string }) {
  const { preferences, updateDay } = usePlanner()
  const { state, busy, error, play } = useSpotify()
  const song = preferences.days?.[date]?.song
  const playing = state?.connected && state.playing?.isTrack ? state.playing : null

  return (
    <div className="px-4 py-3 text-sm">
      {song ? (
        <div className="flex items-center gap-2">
          <Artwork src={song.artwork} />
          <div className="min-w-0 flex-1">
            {song.url
              ? <a href={song.url} target="_blank" rel="noreferrer" className="block truncate font-bold underline-offset-2 hover:underline">{song.title}</a>
              : <p className="truncate font-bold">{song.title}</p>}
            <p className="truncate text-xs text-muted-foreground">{song.subtitle}</p>
          </div>
          {state?.connected && (
            <Button variant="ghost" size="icon" aria-label={`Play ${song.title}`} disabled={busy} onClick={() => play({ uris: [song.uri] })}><Play /></Button>
          )}
          <Button variant="ghost" size="icon" aria-label="Remove song of the day" onClick={() => updateDay(date, { song: undefined })}><X /></Button>
        </div>
      ) : playing?.uri ? (
        <Button variant="outline" className="w-full min-w-0" onClick={() => updateDay(date, { song: {
          title: playing.title, subtitle: playing.subtitle, uri: playing.uri!, url: playing.url, artwork: playing.artwork,
        } })}>
          <span className="truncate">Keep “{playing.title}”</span>
        </Button>
      ) : <p className="text-muted-foreground">Play a song on Spotify to keep it with this day.</p>}
      {error && <p role="alert" className="mt-2 text-xs text-destructive">{error}</p>}
    </div>
  )
}
