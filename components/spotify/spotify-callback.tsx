'use client'

import { useEffect, useState } from 'react'
import { SpotifyError, completeWebLogin } from '@/lib/spotify'

// A login code works only once, and React may run the effect twice in development.
let login: Promise<string | null> | undefined

export function SpotifyCallback() {
  const [error, setError] = useState('')

  useEffect(() => {
    login ??= completeWebLogin()
    login.then(
      (returnTo) => { if (returnTo) window.location.replace(returnTo) },
      (e) => setError(e instanceof SpotifyError ? e.message : 'Could not reach Spotify. Please try again.'),
    )
  }, [])

  return (
    <main className="grid min-h-dvh place-items-center p-6 text-center">
      {error ? (
        <div role="alert">
          <p>{error}</p>
          {/* A full page load, so the next sign-in starts clean. */}
          <a href="/dashboard" className="mt-3 inline-block font-semibold underline">Back to planner</a>
        </div>
      ) : <p role="status">Connecting Spotify…</p>}
    </main>
  )
}
