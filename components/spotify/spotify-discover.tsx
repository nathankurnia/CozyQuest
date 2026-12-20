'use client'

import { useState, type FormEvent } from 'react'
import useSWR from 'swr'
import { ListMusic, Search, UserRound } from 'lucide-react'
import { EmptyState } from '@/components/planner/empty-state'
import { PlannerCard } from '@/components/planner/planner-card'
import { usePlanner } from '@/components/planner/planner-provider'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  getRecentSpotifySongs, getTopSpotifyArtists, getTopSpotifySongs, searchSpotify,
  type SpotifyArtist, type SpotifyPlaylist, type SpotifySong,
} from '@/lib/spotify'
import { Artwork, SongList, songsFrom } from './song-list'
import { SpotifyLogo } from './spotify-logo'
import { spotifyErrorMessage, useSpotify } from './use-spotify'

const VIEWS = { search: 'Search', recent: 'Recently played', songs: 'Top songs', artists: 'Top artists' }
type View = keyof typeof VIEWS
interface Found { songs?: SpotifySong[]; playlists?: SpotifyPlaylist[]; artists?: SpotifyArtist[] }

async function find(view: View, query: string): Promise<Found> {
  if (view === 'search') return searchSpotify(query)
  if (view === 'recent') return { songs: await getRecentSpotifySongs() }
  if (view === 'songs') return { songs: await getTopSpotifySongs() }
  return { artists: await getTopSpotifyArtists() }
}

export function SpotifyDiscover() {
  const { state, busy, session, error: playError, play, connect } = useSpotify()
  const [view, setView] = useState<View>('search')
  const [query, setQuery] = useState('')
  const extras = state?.connected && state.extras
  const locked = view !== 'search' && !extras
  const { data, error, isLoading } = useSWR(
    locked || (view === 'search' && !query) ? null : ['spotify-discover', session, view, view === 'search' ? query : ''],
    () => find(view, query),
    { revalidateOnFocus: false, shouldRetryOnError: false },
  )
  const contexts = data?.playlists ?? data?.artists
  const songs = data?.songs

  function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setQuery(String(new FormData(event.currentTarget).get('query')).trim())
  }

  return (
    <PlannerCard title="Find music" icon={Search} action={<SpotifyLogo />}>
      <div role="group" aria-label="Find music by" className="mb-3 flex flex-wrap gap-1.5">
        {(Object.keys(VIEWS) as View[]).map((id) => (
          <Button key={id} size="sm" variant={view === id ? 'default' : 'outline'} aria-pressed={view === id} onClick={() => setView(id)}>
            {VIEWS[id]}
          </Button>
        ))}
      </div>

      {view === 'search' && (
        <form onSubmit={search} className="mb-3 flex gap-2">
          <Input name="query" type="search" aria-label="Search songs and playlists" placeholder="Songs or playlists"
            defaultValue={query} maxLength={200} required />
          <Button type="submit">Search</Button>
        </form>
      )}

      {locked && (
        <EmptyState
          title="One more permission"
          description="Reconnect Spotify to see your listening history, like songs and create playlists."
          action={<Button onClick={connect}>Reconnect Spotify</Button>}
        />
      )}
      {isLoading && <p role="status" className="text-sm text-muted-foreground">Loading…</p>}
      {(error || playError) && <p role="alert" className="mb-2 text-sm text-destructive">{playError || spotifyErrorMessage(error)}</p>}
      {data && !songs?.length && !contexts?.length && (
        <EmptyState title="Nothing here yet" description={view === 'search' ? 'Try another search.' : 'Listen to some music on Spotify first.'} />
      )}

      <div className="max-h-[65vh] overflow-y-auto">
        {!!songs?.length && (
          <SongList key={view + query} songs={songs} disabled={busy}
            onPlay={(song) => play(view === 'search' ? { uris: [song.uri] } : songsFrom(songs, song))} />
        )}
        {!!contexts?.length && (
          <>
            {view === 'search' && <h3 className="mt-3 mb-1 text-sm font-semibold">Playlists</h3>}
            <ul className="grid gap-0.5 sm:grid-cols-2">
              {contexts.map((item) => (
                <li key={item.uri} className="min-w-0">
                  <button type="button" aria-label={`Play ${item.name}`} disabled={busy} onClick={() => play({ contextUri: item.uri })}
                    className="flex w-full items-center gap-3 rounded-xl p-2 text-left text-sm font-bold outline-none enabled:hover:bg-accent/50 focus-visible:ring-3 focus-visible:ring-ring/50">
                    <Artwork src={item.artwork} icon={data?.artists ? UserRound : ListMusic} />
                    <span className="truncate">{item.name}</span>
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>

      {extras && !!songs?.length && <CreatePlaylist key={`create-${view}-${query}`} songs={songs} />}
    </PlannerCard>
  )
}

function CreatePlaylist({ songs }: { songs: SpotifySong[] }) {
  const { createPlaylist } = useSpotify()
  const { preferences, updatePreferences } = usePlanner()
  const uris = songs.filter((song) => song.playable && song.uri.startsWith('spotify:track:')).map((song) => song.uri)
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const name = String(new FormData(event.currentTarget).get('name')).trim()
    if (!name) return
    setBusy(true)
    setError('')
    try {
      const playlist = await createPlaylist(name, uris)
      await updatePreferences({ music: { ...preferences.music, focus: { uri: playlist.uri, name } } })
      setStatus(`“${name}” is in your Spotify and is now your focus playlist.`)
    } catch (e) { setError(spotifyErrorMessage(e)) }
    setBusy(false)
  }

  return (
    <form onSubmit={create} className="mt-3 border-t pt-3">
      <label htmlFor="new-playlist" className="text-sm font-semibold">Make a focus playlist from {uris.length === 1 ? 'this song' : `these ${uris.length} songs`}</label>
      <div className="mt-1.5 flex gap-2">
        <Input id="new-playlist" name="name" defaultValue="CozyQuest Focus" maxLength={100} required />
        <Button type="submit" variant="outline" disabled={busy || !uris.length || !!status}>{busy ? 'Creating…' : 'Create'}</Button>
      </div>
      <p role="status" className="mt-1.5 text-xs text-muted-foreground">{status || 'It will be private.'}</p>
      {error && <p role="alert" className="mt-1.5 text-sm text-destructive">{error}</p>}
    </form>
  )
}
