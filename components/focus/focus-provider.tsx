'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { useSWRConfig } from 'swr'
import { usePlanner } from '@/components/planner/planner-provider'
import { PLAYER_KEY, spotifyErrorMessage } from '@/components/spotify/use-spotify'
import { readState, writeState } from '@/lib/device-storage'
import { notify, scheduleFocusEnd, type Notice } from '@/lib/notify'
import {
  focusedTime, nextPhase, pauseFocus, resumeFocus, sleptThrough, startFocus, type FocusPlan, type FocusSession,
} from '@/lib/planner/focus'
import { getSpotifyState, playSpotify, sendSpotifyCommand, spotifyConfigured, type SpotifyState } from '@/lib/spotify'

const KEY = 'cozyquest-focus-v1'

/** In the Windows app: minimizes chosen apps while they are in front. */
interface BlockerBridge {
  apps(): Promise<{ name: string; label: string }[]>
  start(names: string[]): Promise<void>
  stop(): Promise<void>
  onBlocked(listener: (name: string) => void): () => void
}
declare global { interface Window { cozyBlocker?: BlockerBridge } }

interface FocusContextValue {
  session: FocusSession | null
  /** Whether a round is running now: not paused and not a break. */
  focusing: boolean
  /** Whether the full screen is open. */
  screen: boolean
  setScreen: (open: boolean) => void
  /** A music problem. The timer keeps running regardless. */
  error: string
  start: (plan: FocusPlan) => void
  pause: () => void
  resume: () => void
  skip: () => void
  stop: () => void
}
const FocusContext = createContext<FocusContextValue | null>(null)

async function load(): Promise<FocusSession | null> {
  const saved = await readState(KEY)
  if (!saved) return null
  try { return JSON.parse(saved) } catch { return null }
}

const phaseNotice = (next: FocusSession | null): Notice => ({
  id: 'focus',
  ...(!next ? { title: 'Focus session complete', body: 'You finished all your rounds.' }
    : next.phase === 'focus' ? { title: 'Back to focus', body: 'Your break is over.' }
      : { title: next.long ? 'Time for a long break' : 'Time for a break', body: 'Your focus round is done.' }),
})

/** Keeps the timer running across pages, and pauses the music during breaks. */
export function FocusProvider({ children }: { children: React.ReactNode }) {
  const { mutate } = useSWRConfig()
  const { preferences, recordFocus } = usePlanner()
  const enabled = preferences.notifications !== false
  const [screen, setScreen] = useState(false)
  const [session, setSession] = useState<FocusSession | null>(null)
  const [error, setError] = useState('')
  const current = useRef<FocusSession | null>(null)
  const moving = useRef(false)
  const music = useRef<Promise<void>>(Promise.resolve())

  const show = useCallback((next: FocusSession | null) => {
    current.current = next
    setSession(next)
  }, [])
  const commit = useCallback((next: FocusSession | null) => {
    show(next)
    return writeState(KEY, next ? JSON.stringify(next) : '')
      .catch((e) => console.error('Could not save the focus timer', e))
  }, [show])

  /** Runs music changes one after another, so quick clicks cannot overtake each other. */
  const withMusic = useCallback((change: () => Promise<SpotifyState | undefined>) => {
    if (!spotifyConfigured) return
    setError('')
    music.current = music.current.then(async () => {
      try {
        const state = await change()
        if (state) await mutate(PLAYER_KEY, state, { revalidate: false })
      } catch (e) { setError(spotifyErrorMessage(e)) }
    })
  }, [mutate])

  /** `last`: the session is over, so there is nothing to resume later. */
  const pauseMusic = useCallback((last = false) => withMusic(async () => {
    const state = await getSpotifyState()
    if (!state.connected || !state.playing?.isPlaying || !!current.current === last) return
    const paused = await sendSpotifyCommand('pause')
    if (current.current) await commit({ ...current.current, musicPaused: true })
    return paused
  }), [commit, withMusic])

  const resumeMusic = useCallback(() => withMusic(async () => {
    if (!current.current?.musicPaused) return
    await commit({ ...current.current, musicPaused: false })
    const state = await getSpotifyState()
    if (!state.connected || state.playing?.isPlaying) return
    return sendSpotifyCommand('play')
  }), [commit, withMusic])

  const advance = useCallback(async () => {
    if (moving.current) return
    moving.current = true
    const move = async () => {
      const before = current.current
      if (!before) return
      // Another tab may have moved on already; then this one only follows.
      // The timer goes on even when its state cannot be read.
      const saved = await load().catch(() => before)
      if (saved?.endsAt !== before.endsAt || saved?.phase !== before.phase) return show(saved)
      const now = Date.now()
      const next = nextPhase(before, now)
      const focused = focusedTime(before, now)
      if (focused) recordFocus(focused)
      await commit(next)
      if (!next) setScreen(false)
      if (sleptThrough(before, now)) return
      if (enabled && before.endsAt !== null && now >= before.endsAt) notify(phaseNotice(next))
      if (!next) pauseMusic(true)
      else if (next.phase === 'break') pauseMusic()
      else resumeMusic()
    }
    try {
      if (navigator.locks) await navigator.locks.request(KEY, move)
      else await move()
    } finally { moving.current = false }
  }, [commit, enabled, pauseMusic, recordFocus, resumeMusic, show])

  useEffect(() => {
    const follow = (event: StorageEvent) => { if (event.key === KEY) void load().then(show) }
    void load().then((saved) => { if (saved && !current.current) show(saved) })
      .catch((e) => console.error('Could not load the focus timer', e))
    window.addEventListener('storage', follow)
    return () => window.removeEventListener('storage', follow)
  }, [show])

  const endsAt = session?.endsAt
  useEffect(() => {
    scheduleFocusEnd(enabled && session && session.endsAt !== null ? { ...phaseNotice(nextPhase(session, session.endsAt)), at: session.endsAt } : null)
  }, [enabled, session])

  const focusing = session?.phase === 'focus' && session.endsAt !== null
  const blocked = JSON.stringify(preferences.focusMode?.blocked ?? [])
  useEffect(() => {
    const blocker = window.cozyBlocker
    const apps: { name: string; label: string }[] = JSON.parse(blocked)
    if (!blocker || !focusing || !apps.length) return
    let last = 0
    const unsubscribe = blocker.onBlocked((name) => {
      if (Date.now() - last < 15_000) return
      last = Date.now()
      const label = apps.find((app) => app.name.toLowerCase() === name.toLowerCase())?.label ?? name
      notify({ id: 'blocked', title: `${label} can wait`, body: 'It is blocked until your focus round ends.' })
    })
    void blocker.start(apps.map((app) => app.name)).catch((e) => console.error('Could not block apps', e))
    return () => {
      unsubscribe()
      void blocker.stop().catch((e) => console.error('Could not stop blocking apps', e))
    }
  }, [blocked, focusing])
  useEffect(() => {
    if (endsAt == null) return
    const timer = setInterval(() => { if (Date.now() >= endsAt) void advance() }, 1000)
    return () => clearInterval(timer)
  }, [endsAt, advance])

  /** Keeps the time of a round that is given up early. */
  const recordCurrent = useCallback(() => {
    const focused = current.current && focusedTime(current.current, Date.now())
    if (focused) recordFocus(focused)
  }, [recordFocus])

  const openScreen = !!preferences.focusMode?.screen
  const value = useMemo<FocusContextValue>(() => ({
    session,
    focusing,
    screen: screen && !!session,
    setScreen,
    error,
    start: (plan) => {
      recordCurrent()
      void commit(startFocus(plan, Date.now(), crypto.randomUUID()))
      if (openScreen) setScreen(true)
      const { playlist } = plan
      if (playlist) withMusic(async () => {
        const state = await playSpotify({ contextUri: playlist.uri })
        if (!state.connected) setError('Connect Spotify to play your playlist.')
        return state
      })
    },
    pause: () => {
      if (!session) return
      void commit(pauseFocus(session, Date.now()))
      pauseMusic()
    },
    resume: () => {
      if (!session) return
      void commit(resumeFocus(session, Date.now()))
      if (session.phase === 'focus') resumeMusic()
    },
    skip: () => void advance(),
    stop: () => {
      setError('')
      recordCurrent()
      setScreen(false)
      void commit(null)
    },
  }), [advance, commit, error, focusing, openScreen, pauseMusic, recordCurrent, resumeMusic, screen, session, withMusic])

  return <FocusContext.Provider value={value}>{children}</FocusContext.Provider>
}

export function useFocus() {
  const value = useContext(FocusContext)
  if (!value) throw new Error('useFocus must be used within a FocusProvider')
  return value
}
