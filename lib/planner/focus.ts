import type { PlaylistPick } from './types'

export const DEFAULT_WORK = 25
export const DEFAULT_BREAK = 5

export interface FocusPlan {
  label: string
  workMinutes: number
  breakMinutes: number
  playlist?: PlaylistPick
}

export interface FocusSession extends FocusPlan {
  phase: 'focus' | 'break'
  round: number
  /** Timestamp while running, or null while paused. */
  endsAt: number | null
  /** Milliseconds left, used while paused. */
  left: number
  /** Whether the timer paused the music, and so should resume it. */
  musicPaused: boolean
}

const MINUTE = 60_000
// Background tabs may tick only once a minute. Anything later means the device slept.
const LATE = 2 * MINUTE

export function startFocus(plan: FocusPlan, now: number): FocusSession {
  const left = plan.workMinutes * MINUTE
  return { ...plan, phase: 'focus', round: 1, endsAt: now + left, left, musicPaused: false }
}

export const timeLeft = (session: FocusSession, now: number) =>
  Math.max(0, session.endsAt === null ? session.left : session.endsAt - now)

export const pauseFocus = (session: FocusSession, now: number): FocusSession =>
  ({ ...session, left: timeLeft(session, now), endsAt: null })

export const resumeFocus = (session: FocusSession, now: number): FocusSession =>
  ({ ...session, endsAt: now + session.left })

export const sleptThrough = (session: FocusSession, now: number) =>
  session.endsAt !== null && now - session.endsAt > LATE

/** Moves to the next phase. After a long sleep it waits there, so music never starts unexpectedly. */
export function nextPhase(session: FocusSession, now: number): FocusSession {
  const phase = session.phase === 'focus' ? 'break' : 'focus'
  const left = (phase === 'focus' ? session.workMinutes : session.breakMinutes) * MINUTE
  return {
    ...session, phase, left,
    round: session.round + (phase === 'focus' ? 1 : 0),
    endsAt: sleptThrough(session, now) ? null : now + left,
  }
}
