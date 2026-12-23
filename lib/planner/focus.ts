import { addDays, getWeekDays, toISODate } from './date'
import type { CategoryId, FocusEntry, PlaylistPick } from './types'

export const DEFAULT_WORK = 25
export const DEFAULT_BREAK = 5
export const DEFAULT_LONG_BREAK = 15
export const DEFAULT_LONG_EVERY = 4

export interface FocusPlan {
  label: string
  workMinutes: number
  breakMinutes: number
  playlist?: PlaylistPick
  longBreakMinutes?: number
  /** Rounds before a long break. */
  longEvery?: number
  /** Rounds until the session is complete. */
  goal?: number
  categoryId?: CategoryId
  taskId?: string
}

export interface FocusSession extends FocusPlan {
  id: string
  phase: 'focus' | 'break'
  /** Whether this break is a long one. */
  long?: boolean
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

export function startFocus(plan: FocusPlan, now: number, id = String(now)): FocusSession {
  const left = plan.workMinutes * MINUTE
  return { ...plan, id, phase: 'focus', round: 1, endsAt: now + left, left, musicPaused: false }
}

export const timeLeft = (session: FocusSession, now: number) =>
  Math.max(0, session.endsAt === null ? session.left : session.endsAt - now)

export const pauseFocus = (session: FocusSession, now: number): FocusSession =>
  ({ ...session, left: timeLeft(session, now), endsAt: null })

export const resumeFocus = (session: FocusSession, now: number): FocusSession =>
  ({ ...session, endsAt: now + session.left })

export const sleptThrough = (session: FocusSession, now: number) =>
  session.endsAt !== null && now - session.endsAt > LATE

/**
 * Moves to the next phase, or returns null when the last round is done.
 * After a long sleep it waits there, so music never starts unexpectedly.
 */
export function nextPhase(session: FocusSession, now: number): FocusSession | null {
  if (session.phase === 'focus' && session.goal && session.round >= session.goal) return null
  const phase = session.phase === 'focus' ? 'break' : 'focus'
  const long = phase === 'break' && !!session.longEvery && session.round % session.longEvery === 0
  const rest = long ? session.longBreakMinutes ?? DEFAULT_LONG_BREAK : session.breakMinutes
  const left = (phase === 'focus' ? session.workMinutes : rest) * MINUTE
  return {
    ...session, phase, long, left,
    round: session.round + (phase === 'focus' ? 1 : 0),
    endsAt: sleptThrough(session, now) ? null : now + left,
  }
}

// --- History ---

/** The time focused in this round so far, or null during a break or below a minute. */
export function focusedTime(session: FocusSession, now: number): FocusEntry | null {
  if (session.phase !== 'focus') return null
  const minutes = Math.floor((session.workMinutes * MINUTE - timeLeft(session, now)) / MINUTE)
  if (minutes < 1) return null
  // A round can end while the device sleeps; then it counts for when it ended.
  const at = session.endsAt === null ? now : Math.min(now, session.endsAt)
  return {
    id: `${session.id}-${session.round}`, date: toISODate(new Date(at)), at, minutes, label: session.label,
    ...(session.categoryId && { categoryId: session.categoryId }), ...(session.taskId && { taskId: session.taskId }),
  }
}

/** Coins for focused time: 13 for 25 minutes. Very short rounds earn nothing. */
export const focusReward = (minutes: number) => minutes < 5 ? 0 : Math.round(minutes / 2)

export function focusStats(log: FocusEntry[], today: string) {
  const perDay = new Map<string, number>()
  for (const { date, minutes } of log) perDay.set(date, (perDay.get(date) ?? 0) + minutes)
  const week = getWeekDays(today).map((date) => ({ date, minutes: perDay.get(date) ?? 0 }))
  // Today does not break the streak before it is over.
  let day = perDay.has(today) ? today : addDays(today, -1)
  let streak = 0
  for (; perDay.has(day); day = addDays(day, -1)) streak++
  return { today: perDay.get(today) ?? 0, week, weekTotal: week.reduce((sum, d) => sum + d.minutes, 0), streak }
}
