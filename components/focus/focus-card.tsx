'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { Pause, Play, SkipForward, Square, Timer } from 'lucide-react'
import { PlannerCard } from '@/components/planner/planner-card'
import { usePlanner } from '@/components/planner/planner-provider'
import { PlaylistSelect } from '@/components/spotify/playlist-select'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { DEFAULT_BREAK, DEFAULT_WORK, timeLeft, type FocusSession } from '@/lib/planner/focus'
import { focusPlaylist, scenePlaylist } from '@/lib/planner/music'
import type { CategoryId, MusicPreferences } from '@/lib/planner/types'
import { useFocus } from './focus-provider'

function useCountdown(session: FocusSession) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (session.endsAt === null) return
    const refresh = () => setNow(Date.now())
    refresh()
    const timer = setInterval(refresh, 500)
    return () => clearInterval(timer)
  }, [session.endsAt])
  const seconds = Math.ceil(timeLeft(session, now) / 1000)
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
}

const phaseLabel = (session: FocusSession) =>
  (session.phase === 'break' ? 'Break' : `Focus ${session.round}`) + (session.endsAt === null ? ' · paused' : '')

/** Starts a session with the saved lengths and the best matching playlist. */
export function useStartFocus() {
  const { preferences } = usePlanner()
  const { start } = useFocus()
  return (label: string, category?: CategoryId) => start({
    label,
    workMinutes: preferences.music?.workMinutes ?? DEFAULT_WORK,
    breakMinutes: preferences.music?.breakMinutes ?? DEFAULT_BREAK,
    playlist: focusPlaylist(preferences, category),
  })
}

export function FocusCard({ className }: { className?: string }) {
  const { session, error } = useFocus()
  return (
    <PlannerCard title="Focus session" icon={Timer} className={className}
      description={session ? session.label : 'Music plays while you focus and pauses for breaks.'}>
      {session ? <Running session={session} /> : <Setup />}
      {error && <p role="alert" className="mt-2 text-sm text-destructive">{error}</p>}
    </PlannerCard>
  )
}

function Running({ session }: { session: FocusSession }) {
  const { pause, resume, skip, stop } = useFocus()
  const time = useCountdown(session)
  const paused = session.endsAt === null
  const skipLabel = session.phase === 'focus' ? 'Skip to break' : 'Skip break'
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="min-w-0">
        <p role="status" className="text-sm font-semibold text-muted-foreground">{phaseLabel(session)}</p>
        <p role="timer" className="font-display text-4xl font-semibold tabular-nums">{time}</p>
        {session.playlist && <p className="truncate text-xs text-muted-foreground">{session.playlist.name}</p>}
      </div>
      <div className="flex gap-1.5">
        <Button size="lg" onClick={paused ? resume : pause}>{paused ? <><Play /> Resume</> : <><Pause /> Pause</>}</Button>
        <Button size="icon-lg" variant="outline" onClick={skip} aria-label={skipLabel} title={skipLabel}><SkipForward /></Button>
        <Button size="icon-lg" variant="outline" onClick={stop} aria-label="End session" title="End session"><Square /></Button>
      </div>
    </div>
  )
}

const clamp = (text: string, max: number, fallback: number) => {
  const value = Math.round(Number(text))
  return value > 0 ? Math.min(max, value) : fallback
}

function Setup() {
  const { preferences, updatePreferences } = usePlanner()
  const { start } = useFocus()
  const { music } = preferences
  const [work, setWork] = useState(String(music?.workMinutes ?? DEFAULT_WORK))
  const [rest, setRest] = useState(String(music?.breakMinutes ?? DEFAULT_BREAK))
  const scene = scenePlaylist(preferences)

  const save = (patch: MusicPreferences) =>
    void updatePreferences({ music: { ...music, ...patch } }).catch((e) => console.error('Could not save focus settings', e))

  return (
    <form className="grid gap-3" onSubmit={(event) => {
      event.preventDefault()
      const workMinutes = clamp(work, 180, DEFAULT_WORK)
      const breakMinutes = clamp(rest, 60, DEFAULT_BREAK)
      save({ workMinutes, breakMinutes })
      start({ label: 'Focus time', workMinutes, breakMinutes, playlist: focusPlaylist(preferences) })
    }}>
      <div className="grid grid-cols-2 gap-3">
        <label className="grid gap-1 text-sm font-semibold">Focus minutes
          <Input type="number" min={1} max={180} required value={work} onChange={(event) => setWork(event.target.value)} />
        </label>
        <label className="grid gap-1 text-sm font-semibold">Break minutes
          <Input type="number" min={1} max={60} required value={rest} onChange={(event) => setRest(event.target.value)} />
        </label>
      </div>
      <label className="grid gap-1 text-sm font-semibold">Playlist
        <PlaylistSelect value={music?.focus} onChange={(focus) => save({ focus })}
          empty={scene ? `Match the theme (${scene.name})` : 'Keep what is playing'} />
      </label>
      <Button type="submit" size="lg"><Play /> Start focus</Button>
    </form>
  )
}

/** A small reminder in the sidebar while a session runs. */
export function FocusStatus() {
  const { session } = useFocus()
  return session && <Status session={session} />
}

function Status({ session }: { session: FocusSession }) {
  const time = useCountdown(session)
  return (
    <Link href="/music" className="mb-3 flex items-center gap-2 rounded-xl bg-sidebar-primary px-3 py-2 text-sm font-bold text-sidebar-primary-foreground">
      <Timer className="size-4 shrink-0" aria-hidden="true" />
      <span className="min-w-0 flex-1 truncate">{phaseLabel(session)}</span>
      <span className="tabular-nums">{time}</span>
    </Link>
  )
}
