'use client'

import { useState } from 'react'
import useSWR from 'swr'
import {
  SpotifyError, connectSpotify, createSpotifyPlaylist, disconnectSpotify, getSpotifyState, moveSpotify, playSpotify,
  seekSpotify, sendSpotifyCommand, setSpotifyRepeat, setSpotifyShuffle, setSpotifyVolume, spotifyConfigured,
  type NowPlaying, type SpotifyCommand, type SpotifyQueue, type SpotifyRepeat, type SpotifyState,
} from '@/lib/spotify'

export const PLAYER_KEY = 'spotify-player'

export const spotifyErrorMessage = (error: unknown) =>
  error instanceof SpotifyError ? error.message : 'Could not reach Spotify. Check your connection.'

// Part of the song list keys, so another account never sees the previous one's lists.
let session = 0
// Part of the playlist list keys, so a new playlist shows up.
let playlistVersion = 0

/** Every caller shares one SWR key, so several players on a page still poll only once. */
export function useSpotify() {
  const { data, error, mutate } = useSWR<SpotifyState>(
    spotifyConfigured ? PLAYER_KEY : null,
    getSpotifyState,
    { refreshInterval: (latest) => (latest?.connected ? 5000 : 0) },
  )
  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState('')

  async function run(action: () => Promise<unknown>) {
    setActionError('')
    try { await action() } catch (e) { setActionError(spotifyErrorMessage(e)) }
  }

  /** Sends a command, showing its expected result until Spotify confirms it. */
  async function update(send: () => Promise<SpotifyState>, expected?: Partial<NowPlaying>) {
    setBusy(true)
    const optimisticData = expected && data?.connected && data.playing
      ? { ...data, playing: { ...data.playing, ...expected } }
      : undefined
    await run(() => mutate(send(), {
      ...(optimisticData && { optimisticData }), rollbackOnError: true, revalidate: false,
    }))
    setBusy(false)
  }

  return {
    state: data,
    busy,
    session,
    playlistsKey: `${session}-playlists-${playlistVersion}`,
    error: actionError || (error ? spotifyErrorMessage(error) : ''),
    connect: () => run(async () => {
      await connectSpotify()
      await mutate()
    }),
    disconnect: () => run(async () => {
      await disconnectSpotify()
      session++
      await mutate({ connected: false }, { revalidate: false })
    }),
    play: (queue: SpotifyQueue) => update(() => playSpotify(queue)),
    control: (command: SpotifyCommand) => update(
      () => sendSpotifyCommand(command),
      command === 'play' || command === 'pause' ? { isPlaying: command === 'play' } : undefined),
    seek: (ms: number) => update(() => seekSpotify(ms), { progress: ms, at: Date.now() }),
    setVolume: (volume: number) => update(() => setSpotifyVolume(volume), { volume }),
    setShuffle: (shuffle: boolean) => update(() => setSpotifyShuffle(shuffle), { shuffle }),
    setRepeat: (repeat: SpotifyRepeat) => update(() => setSpotifyRepeat(repeat), { repeat }),
    moveTo: (deviceId: string) => update(() => moveSpotify(deviceId)),
    createPlaylist: async (name: string, uris: string[]) => {
      const playlist = await createSpotifyPlaylist(name, uris)
      playlistVersion++
      await mutate()
      return playlist
    },
  }
}
