'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { ChartColumn, Maximize2, Pause, Play, SkipForward, Square, Timer } from 'lucide-react'
import { PlannerCard } from '@/components/planner/planner-card'
import { usePlanner } from '@/components/planner/planner-provider'
import { PlaylistSelect } from '@/components/spotify/playlist-select'
import { Button, buttonVariants } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { DEFAULT_BREAK, DEFAULT_LONG_BREAK, DEFAULT_LONG_EVERY, DEFAULT_WORK, timeLeft, type FocusPlan, type FocusSession } from '@/lib/planner/focus'
import { focusPlaylist, scenePlaylist } from '@/lib/planner/music'
import type { CategoryId, FocusPreferences, MusicPreferences, Preferences } from '@/lib/planner/types'
import { BlockedApps } from './blocked-apps'
import { useFocus } from './focus-provider'

export function useCountdown(session: FocusSession) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (session.endsAt === null) return
    const refresh = () => setNow(Date.now())
    refresh()
    const timer = setInterval(refresh, 500)
    return () => clearInterval(timer)
  }, [session.endsAt])
  const left = timeLeft(session, now)
  const seconds = Math.ceil(left / 1000)
  return { left, text: `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}` }
}

export const phaseLabel = (session: FocusSession) =>
  (session.phase === 'break' ? (session.long ? 'Long break' : 'Break') : `Focus ${session.round}${session.goal ? ` of ${session.goal}` : ''}`)
  + (session.endsAt === null ? ' · paused' : '')

const planFor = ({ music, focusMode }: Preferences): Omit<FocusPlan, 'label'> => ({
  workMinutes: music?.workMinutes ?? DEFAULT_WORK,
  breakMinutes: music?.breakMinutes ?? DEFAULT_BREAK,
  longBreakMinutes: focusMode?.longBreakMinutes ?? DEFAULT_LONG_BREAK,
  longEvery: focusMode?.longEvery ?? DEFAULT_LONG_EVERY,
  goal: focusMode?.goal ?? 0,
})

/** Starts a session with the saved lengths and the best matching playlist. */
export function useStartFocus() {
  const { preferences } = usePlanner()
  const { start } = useFocus()
  return (label: string, categoryId?: CategoryId, taskId?: string) => start({
    ...planFor(preferences), label, categoryId, taskId, playlist: focusPlaylist(preferences, categoryId),
  })
}

export function FocusCard({ className, historyLink = true }: { className?: string; historyLink?: boolean }) {
  const { session, error } = useFocus()
  return (
    <PlannerCard title="Focus session" icon={Timer} className={className}
      action={historyLink && <Link href="/focus" className={buttonVariants({ variant: 'ghost', size: 'sm' })}><ChartColumn aria-hidden="true" /> History</Link>}
      description={session ? session.label : 'Music plays while you focus and pauses for breaks.'}>
      {session ? <Running session={session} /> : <Setup />}
      {error && <p role="alert" className="mt-2 text-sm text-destructive">{error}</p>}
    </PlannerCard>
  )
}

function Running({ session }: { session: FocusSession }) {
  const { setScreen } = useFocus()
  const { text } = useCountdown(session)
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="min-w-0">
        <p role="status" className="text-sm font-semibold text-muted-foreground">{phaseLabel(session)}</p>
        <p role="timer" className="font-display text-4xl font-semibold tabular-nums">{text}</p>
        {session.playlist && <p className="truncate text-xs text-muted-foreground">{session.playlist.name}</p>}
      </div>
      <div className="flex gap-1.5">
        <FocusControls session={session} />
        <Button size="icon-lg" variant="outline" onClick={() => setScreen(true)} aria-label="Full screen" title="Full screen"><Maximize2 /></Button>
      </div>
    </div>
  )
}

export function FocusControls({ session }: { session: FocusSession }) {
  const { pause, resume, skip, stop } = useFocus()
  const paused = session.endsAt === null
  const skipLabel = session.phase === 'break' ? 'Skip break' : session.goal && session.round >= session.goal ? 'Finish session' : 'Skip to break'
  return (
    <>
      <Button size="lg" onClick={paused ? resume : pause}>{paused ? <><Play /> Resume</> : <><Pause /> Pause</>}</Button>
      <Button size="icon-lg" variant="outline" onClick={skip} aria-label={skipLabel} title={skipLabel}><SkipForward /></Button>
      <Button size="icon-lg" variant="outline" onClick={stop} aria-label="End session" title="End session"><Square /></Button>
    </>
  )
}

const clamp = (text: string, max: number, fallback: number) => {
  const value = Math.round(Number(text))
  return value > 0 ? Math.min(max, value) : fallback
}
/** Empty or 0 turns the option off. */
const optional = (text: string, max: number) => clamp(text, max, 0)

function Setup() {
  const { preferences, updatePreferences } = usePlanner()
  const { start } = useFocus()
  const { music, focusMode } = preferences
  const plan = planFor(preferences)
  const [work, setWork] = useState(String(music?.workMinutes ?? DEFAULT_WORK))
  const [rest, setRest] = useState(String(music?.breakMinutes ?? DEFAULT_BREAK))
  const [longRest, setLongRest] = useState(String(plan.longBreakMinutes))
  const [every, setEvery] = useState(String(plan.longEvery || ''))
  const [goal, setGoal] = useState(String(plan.goal || ''))
  const scene = scenePlaylist(preferences)

  const save = (patch: MusicPreferences, mode: FocusPreferences = {}) =>
    void updatePreferences({ music: { ...music, ...patch }, focusMode: { ...focusMode, ...mode } }).catch((e) => console.error('Could not save focus settings', e))

  const roundOptions = () => ({ longBreakMinutes: clamp(longRest, 120, DEFAULT_LONG_BREAK), longEvery: optional(every, 20), goal: optional(goal, 20) })
  const saveRounds = () => save({}, roundOptions())

  return (
    <form className="grid gap-3" onSubmit={(event) => {
      event.preventDefault()
      const workMinutes = clamp(work, 180, DEFAULT_WORK)
      const breakMinutes = clamp(rest, 60, DEFAULT_BREAK)
      const rounds = roundOptions()
      save({ workMinutes, breakMinutes }, rounds)
      start({ label: 'Focus time', workMinutes, breakMinutes, ...rounds, playlist: focusPlaylist(preferences) })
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
      <details className="rounded-xl border bg-background/40 px-3 py-2 text-sm">
        <summary className="cursor-pointer font-semibold">More options</summary>
        <div className="mt-3 grid gap-3 pb-1">
          <div className="grid grid-cols-3 items-end gap-3">
            <label className="grid gap-1 font-semibold">Long break minutes
              <Input type="number" min={1} max={120} value={longRest} onChange={(event) => setLongRest(event.target.value)} onBlur={saveRounds} />
            </label>
            <label className="grid gap-1 font-semibold">Long break after rounds
              <Input type="number" min={0} max={20} placeholder="Never" value={every} onChange={(event) => setEvery(event.target.value)} onBlur={saveRounds} />
            </label>
            <label className="grid gap-1 font-semibold">Stop after rounds
              <Input type="number" min={0} max={20} placeholder="Never" value={goal} onChange={(event) => setGoal(event.target.value)} onBlur={saveRounds} />
            </label>
          </div>
          <Option checked={!!focusMode?.screen} onChange={(value) => save({}, { screen: value })} label="Start in full screen"
            hint="Windows usually silences notifications from other apps while an app is in full screen." />
          <Option checked={!!focusMode?.quiet} onChange={(value) => save({}, { quiet: value })} label="Hold event reminders until the break"
            hint="You could miss the start of an event during a long round." />
          <BlockedApps value={focusMode?.blocked ?? []} onChange={(blocked) => save({}, { blocked })} />
        </div>
      </details>
      <Button type="submit" size="lg"><Play /> Start focus</Button>
    </form>
  )
}

function Option({ label, hint, checked, onChange }: { label: string; hint: string; checked: boolean; onChange: (value: boolean) => void }) {
  return (
    <label className="flex items-start gap-3">
      <input type="checkbox" className="mt-0.5 size-4 shrink-0 accent-primary" checked={checked} onChange={(event) => onChange(event.target.checked)} />
      <span><span className="font-semibold">{label}</span><span className="block text-xs text-muted-foreground">{hint}</span></span>
    </label>
  )
}

/** A small reminder in the sidebar while a session runs. */
export function FocusStatus() {
  const { session } = useFocus()
  return session && <Status session={session} />
}

function Status({ session }: { session: FocusSession }) {
  const { text } = useCountdown(session)
  return (
    <Link href="/focus" className="mb-3 flex items-center gap-2 rounded-xl bg-sidebar-primary px-3 py-2 text-sm font-bold text-sidebar-primary-foreground">
      <Timer className="size-4 shrink-0" aria-hidden="true" />
      <span className="min-w-0 flex-1 truncate">{phaseLabel(session)}</span>
      <span className="tabular-nums">{text}</span>
    </Link>
  )
}
