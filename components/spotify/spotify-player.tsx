'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import useSWR from 'swr'
import { ChevronDown, Heart, ListMusic, Pause, Play, Repeat, Repeat1, Shuffle, SkipBack, SkipForward, Sprout, Volume2 } from 'lucide-react'
import { usePlanner } from '@/components/planner/planner-provider'
import { Button } from '@/components/ui/button'
import { scenePlaylist } from '@/lib/planner/music'
import {
  getSpotifyDevices, getSpotifyQueue, isSpotifySaved, previewSpotifyVolume, saveToSpotify, spotifyConfigured,
  type NowPlaying, type SpotifyRepeat,
} from '@/lib/spotify'
import { cn } from '@/lib/utils'
import { CommitSlider } from './commit-slider'
import { songTime } from './song-list'
import { SpotifyLogo } from './spotify-logo'
import { spotifyErrorMessage, useSpotify } from './use-spotify'

const NEXT_REPEAT: Record<SpotifyRepeat, SpotifyRepeat> = { off: 'context', context: 'track', track: 'off' }
const REPEAT_LABEL: Record<SpotifyRepeat, string> = { off: 'Repeat is off', context: 'Repeating all', track: 'Repeating this song' }
const ON = 'bg-accent text-accent-foreground'
const ONCE = { revalidateOnFocus: false, shouldRetryOnError: false }

export function SpotifyPlayer({ className }: { className?: string }) {
  const spotify = useSpotify()
  const { state, busy, error, connect, control, play } = spotify
  const { preferences } = usePlanner()
  const [more, setMore] = useState(false)
  const playing = state?.connected ? state.playing : null
  const toggle = playing?.isPlaying ? 'pause' : 'play'
  const scene = scenePlaylist(preferences)

  return (
    <section
      aria-label="Spotify player"
      className={cn('paper rounded-2xl border-2 border-[#d9c79f] bg-card p-3 text-foreground', className)}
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
        <p className="mt-2 text-xs text-muted-foreground">Nothing is playing. Start a song in Spotify and it will show up here.</p>
      )}

      {playing && (
        <>
          <div className="mt-2.5 flex items-center gap-2.5">
            {playing.artwork && (
              <img src={playing.artwork} alt="" className="size-14 shrink-0 rounded-[4px] object-contain" />
            )}
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-bold" title={playing.title}>{playing.title}</p>
              <p className="truncate text-xs text-muted-foreground" title={playing.subtitle}>{playing.subtitle}</p>
              {playing.device && <p className="truncate text-[11px] text-muted-foreground">On {playing.device}</p>}
            </div>
            {state?.connected && state.extras && playing.isTrack && playing.uri && <LikeButton key={playing.uri} uri={playing.uri} />}
          </div>
          {playing.duration > 0 && <Progress playing={playing} seek={spotify.seek} />}
          <div className="mt-1 flex items-center justify-between">
            <Button variant="ghost" size="icon" aria-label="Shuffle" aria-pressed={playing.shuffle}
              className={cn(playing.shuffle && ON)}
              disabled={busy || playing.disabled.shuffle} onClick={() => spotify.setShuffle(!playing.shuffle)}>
              <Shuffle />
            </Button>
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
            <Button variant="ghost" size="icon" aria-label={REPEAT_LABEL[playing.repeat]} title={REPEAT_LABEL[playing.repeat]}
              className={cn(playing.repeat !== 'off' && ON)}
              disabled={busy || playing.disabled.repeat} onClick={() => spotify.setRepeat(NEXT_REPEAT[playing.repeat])}>
              {playing.repeat === 'track' ? <Repeat1 /> : <Repeat />}
            </Button>
          </div>
        </>
      )}

      {state?.connected && (
        <>
          {scene && (
            <Button variant="outline" size="sm" className="mt-2 w-full min-w-0" disabled={busy}
              title={`Play ${scene.name}`} onClick={() => play({ contextUri: scene.uri })}>
              <Sprout /> <span className="truncate">{scene.name}</span>
            </Button>
          )}
          <div className="mt-2 grid grid-cols-2 gap-1">
            <Link href="/music" className="flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-bold hover:bg-accent">
              <ListMusic className="size-4" aria-hidden="true" />
              Your songs
            </Link>
            <button type="button" aria-expanded={more} onClick={() => setMore(!more)}
              className="flex items-center justify-center gap-1 rounded-lg py-1.5 text-xs font-bold hover:bg-accent">
              Controls <ChevronDown className={cn('size-3.5 transition-transform', more && 'rotate-180')} aria-hidden="true" />
            </button>
          </div>
          {more && <MoreControls spotify={spotify} playing={playing} />}
        </>
      )}

      {error && <p role="alert" className="mt-2 text-xs text-destructive">{error}</p>}
    </section>
  )
}

function Progress({ playing, seek }: { playing: NowPlaying; seek: (ms: number) => Promise<void> }) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (!playing.isPlaying) return
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [playing.isPlaying])
  const position = Math.min(playing.duration, playing.progress + (playing.isPlaying ? Math.max(0, now - playing.at) : 0))
  return (
    <div className="mt-2">
      <CommitSlider label="Position in song" value={position} max={playing.duration} text={songTime}
        disabled={playing.disabled.seek} onCommit={seek} />
      <div className="flex justify-between text-[11px] tabular-nums text-muted-foreground">
        <span>{songTime(position)}</span><span>{songTime(playing.duration)}</span>
      </div>
    </div>
  )
}

function LikeButton({ uri }: { uri: string }) {
  const { session } = useSpotify()
  const { data: saved, mutate } = useSWR(['spotify-saved', session, uri], () => isSpotifySaved(uri), ONCE)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const label = error || (saved ? 'Remove from Liked Songs' : 'Save to Liked Songs')
  return (
    <Button variant="ghost" size="icon" aria-label={label} title={label} aria-pressed={!!saved}
      disabled={busy || saved === undefined}
      onClick={async () => {
        setBusy(true)
        setError('')
        try {
          await saveToSpotify(uri, !saved)
          await mutate(!saved, { revalidate: false })
        } catch (e) { setError(spotifyErrorMessage(e)) }
        setBusy(false)
      }}>
      <Heart className={cn(saved && 'fill-current text-primary', error && 'text-destructive')} />
    </Button>
  )
}

function MoreControls({ spotify, playing }: { spotify: ReturnType<typeof useSpotify>; playing: NowPlaying | null }) {
  const { session, busy } = spotify
  const devices = useSWR(['spotify-devices', session, playing?.device], getSpotifyDevices, ONCE)
  const queue = useSWR(playing ? ['spotify-queue', session, playing.uri, playing.shuffle] : null, getSpotifyQueue, ONCE)
  const active = devices.data?.find((device) => device.active)
  const error = devices.error ?? queue.error

  return (
    <div className="mt-2 flex flex-col gap-2.5 border-t pt-2.5 text-xs">
      {playing?.volume != null && (
        <div className="flex items-center gap-2">
          <Volume2 className="size-4 shrink-0" aria-hidden="true" />
          <CommitSlider label="Volume" value={playing.volume} max={100} text={(value) => `${value}%`}
            onDrag={previewSpotifyVolume} onCommit={spotify.setVolume} />
        </div>
      )}
      <label className="grid gap-1 font-bold">
        Play on
        <select
          value={active?.id ?? ''}
          disabled={busy || !devices.data?.length}
          onChange={async (event) => {
            await spotify.moveTo(event.target.value)
            await devices.mutate()
          }}
          className="h-8 w-full min-w-0 rounded-lg border border-input bg-card px-2 font-normal"
        >
          {!active && <option value="" disabled>{devices.data?.length === 0 ? 'No open Spotify app found' : 'Choose a device'}</option>}
          {devices.data?.map((device) => <option key={device.id} value={device.id}>{device.name}</option>)}
        </select>
      </label>
      {!active && (
        <Button variant="outline" size="sm" disabled={devices.isValidating} onClick={() => devices.mutate()}>Look for devices</Button>
      )}
      {!!queue.data?.length && (
        <div>
          <p className="font-bold">Up next</p>
          <ol className="mt-1 flex flex-col gap-1">
            {queue.data.slice(0, 5).map((song) => (
              <li key={song.position} className="truncate" title={`${song.title} · ${song.subtitle}`}>
                {song.title} <span className="text-muted-foreground">· {song.subtitle}</span>
              </li>
            ))}
          </ol>
        </div>
      )}
      {error && <p role="alert" className="text-destructive">{spotifyErrorMessage(error)}</p>}
    </div>
  )
}
