'use client'

import useSWR from 'swr'
import type { PlaylistPick } from '@/lib/planner/types'
import { getAllSpotifyPlaylists } from '@/lib/spotify'
import { spotifyErrorMessage, useSpotify } from './use-spotify'

export function usePlaylistChoices() {
  const { state, playlistsKey } = useSpotify()
  const { data, error } = useSWR(
    state?.connected && state.library ? ['spotify-choices', playlistsKey] : null,
    getAllSpotifyPlaylists,
    { revalidateOnFocus: false, revalidateIfStale: false, shouldRetryOnError: false },
  )
  return { playlists: data, error: error ? spotifyErrorMessage(error) : '' }
}

export function PlaylistSelect({ value, empty, onChange }: {
  value?: PlaylistPick
  /** What happens without a choice. */
  empty: string
  onChange: (pick: PlaylistPick | undefined) => void
}) {
  const { playlists } = usePlaylistChoices()
  // A saved choice stays visible while the list loads, or when it left the library.
  const missing = value && !playlists?.some((playlist) => playlist.uri === value.uri)
  return (
    <select
      value={value?.uri ?? ''}
      disabled={!playlists && !value}
      onChange={(event) => {
        const picked = playlists?.find((playlist) => playlist.uri === event.target.value)
        onChange(picked && { uri: picked.uri, name: picked.name })
      }}
      className="h-9 w-full min-w-0 rounded-lg border border-input bg-card px-2 text-sm font-normal outline-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-60"
    >
      <option value="">{empty}</option>
      {missing && <option value={value.uri}>{value.name}</option>}
      {playlists?.map((playlist) => <option key={playlist.uri} value={playlist.uri}>{playlist.name}</option>)}
    </select>
  )
}
