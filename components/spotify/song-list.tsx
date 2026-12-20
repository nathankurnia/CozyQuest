'use client'

import { useState } from 'react'
import { useSWRConfig } from 'swr'
import { Check, ListPlus, Music, Play } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { addToSpotifyQueue, type SpotifySong } from '@/lib/spotify'
import { cn } from '@/lib/utils'
import { spotifyErrorMessage, useSpotify } from './use-spotify'

export function songTime(ms: number) {
  const seconds = Math.floor(ms / 1000)
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
}

export function Artwork({ src, icon: Icon = Music }: { src?: string; icon?: typeof Music }) {
  return src ? (
    <img src={src} alt="" loading="lazy" className="size-11 shrink-0 rounded-[4px] object-cover" />
  ) : (
    <span aria-hidden="true" className="flex size-11 shrink-0 items-center justify-center rounded-[4px] bg-accent text-accent-foreground">
      <Icon className="size-5" />
    </span>
  )
}

/** Songs to play from a position onwards, which is how Spotify takes a list that is not a playlist. */
export const songsFrom = (songs: SpotifySong[], first: SpotifySong) => ({
  uris: songs.filter((song) => song.playable && song.position >= first.position).slice(0, 50).map((song) => song.uri),
})

export function SongList({ songs, disabled, onPlay }: {
  songs: SpotifySong[]
  disabled: boolean
  onPlay: (song: SpotifySong) => void
}) {
  const { state } = useSpotify()
  const { mutate } = useSWRConfig()
  const [queued, setQueued] = useState<number | null>(null)
  const [error, setError] = useState('')
  const nowPlaying = state?.connected ? state.playing?.url : undefined

  async function enqueue(song: SpotifySong) {
    setError('')
    try {
      await addToSpotifyQueue(song.uri)
      setQueued(song.position)
      await mutate((key) => Array.isArray(key) && key[0] === 'spotify-queue')
    } catch (e) { setError(spotifyErrorMessage(e)) }
  }

  return (
    <>
      {error && <p role="alert" className="mb-2 text-sm text-destructive">{error}</p>}
      <p role="status" className="sr-only">{queued !== null && 'Added to queue'}</p>
      <ol className="flex flex-col gap-0.5">
        {songs.map((song) => {
          const current = !!song.url && song.url === nowPlaying
          return (
            <li key={song.position} className="flex items-center gap-1">
              <button
                type="button"
                aria-label={`Play ${song.title}${song.subtitle && ` by ${song.subtitle}`}`}
                aria-current={current || undefined}
                disabled={disabled || !song.playable}
                onClick={() => onPlay(song)}
                className={cn(
                  'group flex min-w-0 flex-1 items-center gap-3 rounded-xl p-2 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
                  current ? 'bg-accent text-accent-foreground' : 'enabled:hover:bg-accent/50',
                  !song.playable && 'opacity-60',
                )}
              >
                <Artwork src={song.artwork} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-bold">{song.title}</span>
                  <span className="block truncate text-xs text-muted-foreground">{song.subtitle}</span>
                </span>
                <span className="text-xs tabular-nums text-muted-foreground">{songTime(song.duration)}</span>
                <Play className={cn('size-4 shrink-0 text-primary', !song.playable && 'invisible')} aria-hidden="true" />
              </button>
              <Button variant="ghost" size="icon" aria-label={`Add ${song.title} to queue`} title="Add to queue"
                disabled={!song.playable} onClick={() => enqueue(song)}>
                {queued === song.position ? <Check /> : <ListPlus />}
              </Button>
            </li>
          )
        })}
      </ol>
    </>
  )
}
