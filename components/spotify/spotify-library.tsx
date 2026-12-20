'use client'

import { useState } from 'react'
import useSWRInfinite from 'swr/infinite'
import { Heart, ListMusic, Music } from 'lucide-react'
import { EmptyState } from '@/components/planner/empty-state'
import { PlannerCard } from '@/components/planner/planner-card'
import { Button } from '@/components/ui/button'
import {
  getSpotifyPlaylists, getSpotifySongs, spotifyConfigured,
  type SpotifyPage, type SpotifyPlaylist, type SpotifySong,
} from '@/lib/spotify'
import { cn } from '@/lib/utils'
import { PlaylistPlans } from './playlist-plans'
import { Artwork, SongList, songsFrom } from './song-list'
import { SpotifyDiscover } from './spotify-discover'
import { SpotifyLogo } from './spotify-logo'
import { spotifyErrorMessage, useSpotify } from './use-spotify'

// Spotify limits how often an app may ask, so lists reload only when they are opened.
const LIST_OPTIONS = { revalidateFirstPage: false, revalidateOnFocus: false, shouldRetryOnError: false }

function usePages<T>(name: string, load: (offset: number) => Promise<SpotifyPage<T>>) {
  const { data, error, size, setSize, isValidating, mutate } = useSWRInfinite(
    (index, previous: SpotifyPage<T> | null) => {
      const offset = index === 0 ? 0 : previous?.next
      return offset == null ? null : ['spotify-library', name, offset] as const
    },
    ([, , offset]) => load(offset),
    LIST_OPTIONS,
  )
  return {
    items: data?.flatMap((page) => page.items),
    total: data?.[0]?.total,
    error: error ? spotifyErrorMessage(error) : '',
    loading: isValidating,
    more: data?.at(-1)?.next != null,
    // After a failed page the size already includes it, so only that request is repeated.
    loadMore: () => (error ? mutate() : setSize(size + 1)),
  }
}

const songCount = (total: number) => `${total.toLocaleString('en')} ${total === 1 ? 'song' : 'songs'}`

function ListFooter({ list }: { list: { error: string; loading: boolean; more: boolean; loadMore: () => unknown } }) {
  return (
    <>
      {list.error && <p role="alert" className="mt-3 text-sm text-destructive">{list.error}</p>}
      {(list.more || list.error) && (
        <Button variant="outline" size="sm" className="mt-3 w-full" disabled={list.loading} onClick={list.loadMore}>
          {list.loading ? 'Loading…' : list.error ? 'Try again' : 'Load more'}
        </Button>
      )}
    </>
  )
}

export function SpotifyLibrary() {
  const { state, error, connect } = useSpotify()

  if (state?.connected && state.library) return (
    <>
      <Library />
      <SpotifyDiscover />
      <PlaylistPlans />
    </>
  )

  let body = <p role="status" className="text-sm text-muted-foreground">Loading your music…</p>
  if (!spotifyConfigured) {
    body = <p className="text-sm">Add a Spotify Client ID to see your songs (see README).</p>
  } else if (state) {
    body = (
      <EmptyState
        title={state.connected ? 'One more permission' : 'Connect your Spotify'}
        description={state.connected
          ? 'Reconnect Spotify so CozyQuest can read your playlists and Liked Songs.'
          : 'Your playlists and Liked Songs will show up here.'}
        action={<Button onClick={connect}>{state.connected ? 'Reconnect Spotify' : 'Connect Spotify'}</Button>}
      />
    )
  } else if (error) body = <></>

  return (
    <PlannerCard title="Your songs" icon={Music} action={<SpotifyLogo />}>
      {body}
      {error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}
    </PlannerCard>
  )
}

function Library() {
  const { playlistsKey } = useSpotify()
  const [selected, setSelected] = useState<SpotifyPlaylist | null>(null)
  const playlists = usePages(playlistsKey, getSpotifyPlaylists)

  const row = (playlist: SpotifyPlaylist | null) => {
    const active = selected?.id === playlist?.id
    const detail = playlist
      ? [playlist.total != null && songCount(playlist.total), playlist.owner].filter(Boolean).join(' · ')
      : 'Songs you saved'
    return (
      <li key={playlist?.id ?? 'liked'}>
        <button
          type="button"
          aria-pressed={active}
          onClick={() => setSelected(playlist)}
          className={cn(
            'flex w-full items-center gap-3 rounded-xl p-2 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
            active ? 'bg-accent text-accent-foreground' : 'hover:bg-accent/50',
          )}
        >
          <Artwork src={playlist?.artwork} icon={playlist ? ListMusic : Heart} />
          <span className="min-w-0">
            <span className="block truncate text-sm font-bold">{playlist?.name ?? 'Liked Songs'}</span>
            <span className="block truncate text-xs text-muted-foreground">{detail}</span>
          </span>
        </button>
      </li>
    )
  }

  return (
    <div className="grid grid-cols-1 items-start gap-3.5 lg:grid-cols-12">
      <PlannerCard title="Playlists" icon={ListMusic} className="min-w-0 lg:col-span-4">
        {/* A short scrolling list on phones keeps the songs within reach. */}
        <ul className="flex max-h-64 flex-col gap-1 overflow-y-auto lg:max-h-[65vh]">
          {row(null)}
          {playlists.items?.map(row)}
        </ul>
        {!playlists.items && playlists.loading && <p role="status" className="mt-2 text-sm text-muted-foreground">Loading playlists…</p>}
        <ListFooter list={playlists} />
      </PlannerCard>
      <Songs key={selected?.id ?? 'liked'} playlist={selected} />
    </div>
  )
}

function Songs({ playlist }: { playlist: SpotifyPlaylist | null }) {
  const { busy, error, play, session } = useSpotify()
  const songs = usePages(`${session}-songs-${playlist?.id ?? 'liked'}`, (offset) => getSpotifySongs(playlist?.id ?? null, offset))

  const playFrom = (song: SpotifySong) => play(playlist
    ? { contextUri: playlist.uri, position: song.position }
    : songsFrom(songs.items ?? [], song))

  return (
    <PlannerCard
      title={playlist?.name ?? 'Liked Songs'}
      icon={playlist ? Music : Heart}
      description={songs.total != null ? songCount(songs.total) : undefined}
      action={<SpotifyLogo />}
      className="min-w-0 lg:col-span-8"
      headingId="spotify-songs"
    >
      {error && <p role="alert" className="mb-3 text-sm text-destructive">{error}</p>}
      {!songs.items && songs.loading && <p role="status" className="text-sm text-muted-foreground">Loading songs…</p>}
      {songs.items?.length === 0 && !songs.more && <EmptyState title="No songs here yet" description="Songs you add in Spotify will show up here." />}
      {songs.items && <SongList songs={songs.items} disabled={busy} onPlay={playFrom} />}
      <ListFooter list={songs} />
      {playlist?.url && (
        <a href={playlist.url} target="_blank" rel="noreferrer" className="mt-3 inline-block text-xs font-semibold underline underline-offset-2">
          Open playlist in Spotify
        </a>
      )}
    </PlannerCard>
  )
}
