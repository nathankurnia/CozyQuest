'use client'

import { useState } from 'react'
import useSWR from 'swr'
import {
  SpotifyError, connectSpotify, disconnectSpotify, getSpotifyState, sendSpotifyCommand, spotifyConfigured,
  type SpotifyCommand, type SpotifyState,
} from '@/lib/spotify'

const message = (error: unknown) =>
  error instanceof SpotifyError ? error.message : 'Could not reach Spotify. Check your connection.'

/** Every caller shares one SWR key, so several players on a page still poll only once. */
export function useSpotify() {
  const { data, error, mutate } = useSWR<SpotifyState>(
    spotifyConfigured ? 'spotify-player' : null,
    getSpotifyState,
    { refreshInterval: (latest) => (latest?.connected ? 5000 : 0) },
  )
  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState('')

  async function run(action: () => Promise<unknown>) {
    setActionError('')
    try { await action() } catch (e) { setActionError(message(e)) }
  }

  return {
    state: data,
    busy,
    error: actionError || (error ? message(error) : ''),
    connect: () => run(async () => {
      await connectSpotify()
      await mutate()
    }),
    disconnect: () => run(async () => {
      await disconnectSpotify()
      await mutate({ connected: false }, { revalidate: false })
    }),
    control: async (command: SpotifyCommand) => {
      setBusy(true)
      const toggles = command === 'play' || command === 'pause'
      const optimisticData = toggles && data?.connected && data.playing
        ? { ...data, playing: { ...data.playing, isPlaying: command === 'play' } }
        : undefined
      await run(() => mutate(sendSpotifyCommand(command), {
        ...(optimisticData && { optimisticData }), rollbackOnError: true, revalidate: false,
      }))
      setBusy(false)
    },
  }
}
