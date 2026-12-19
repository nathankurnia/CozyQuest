'use client'

import { Pause, Play, SkipBack, SkipForward } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { spotifyConfigured } from '@/lib/spotify'
import { cn } from '@/lib/utils'
import { SpotifyLogo } from './spotify-logo'
import { useSpotify } from './use-spotify'

export function SpotifyPlayer({ className }: { className?: string }) {
  const { state, busy, error, connect, control } = useSpotify()
  const playing = state?.connected ? state.playing : null
  const toggle = playing?.isPlaying ? 'pause' : 'play'

  return (
    <section
      aria-label="Spotify player"
      className={cn('paper rounded-2xl border-2 border-[#d9c79f] bg-[#f3ead6] p-3 text-[#3b3322]', className)}
    >
      <div className="flex items-center justify-between gap-2">
        <SpotifyLogo />
        {state?.connected && (
          <a
            href={playing?.url ?? 'https://open.spotify.com/'}
            target="_blank"
            rel="noreferrer"
            className="text-xs font-semibold underline underline-offset-2"
          >
            Open Spotify
          </a>
        )}
      </div>

      {!spotifyConfigured && <p className="mt-2 text-xs">Add a Spotify Client ID to enable the player (see README).</p>}

      {state && !state.connected && (
        <Button size="sm" className="mt-2.5 w-full" onClick={connect}>Connect Spotify</Button>
      )}

      {state?.connected && !playing && (
        <p className="mt-2 text-xs text-[#5a5038]">Nothing is playing. Start a song in Spotify and it will show up here.</p>
      )}

      {playing && (
        <>
          <div className="mt-2.5 flex items-center gap-2.5">
            {playing.artwork && (
              <img src={playing.artwork} alt="" className="size-14 shrink-0 rounded-[4px] object-contain" />
            )}
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-bold" title={playing.title}>{playing.title}</p>
              <p className="truncate text-xs text-[#5a5038]" title={playing.subtitle}>{playing.subtitle}</p>
              {playing.device && <p className="truncate text-[11px] text-[#5a5038]">On {playing.device}</p>}
            </div>
          </div>
          <div className="mt-2 flex items-center justify-center gap-2">
            <Button variant="ghost" size="icon-lg" aria-label="Previous track"
              disabled={busy || playing.disabled.previous} onClick={() => control('previous')}>
              <SkipBack />
            </Button>
            <Button size="icon-lg" className="rounded-full" aria-label={toggle === 'pause' ? 'Pause' : 'Play'}
              disabled={busy || playing.disabled[toggle]} onClick={() => control(toggle)}>
              {toggle === 'pause' ? <Pause /> : <Play />}
            </Button>
            <Button variant="ghost" size="icon-lg" aria-label="Next track"
              disabled={busy || playing.disabled.next} onClick={() => control('next')}>
              <SkipForward />
            </Button>
          </div>
        </>
      )}

      {error && <p role="alert" className="mt-2 text-xs text-destructive">{error}</p>}
    </section>
  )
}
