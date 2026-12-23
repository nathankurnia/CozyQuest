'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { BellRing, FolderSync, X } from 'lucide-react'
import { useBackup } from '@/components/backup/backup-provider'
import { useFocus } from '@/components/focus/focus-provider'
import { usePlanner } from '@/components/planner/planner-provider'
import { Button } from '@/components/ui/button'
import { IOS_REMINDERS, NOTICE_EVENT, NOTIFY_ALLOWED_EVENT, notify, scheduleReminders, type Notice } from '@/lib/notify'
import { formatDate, formatRelativeDay, toISODate } from '@/lib/planner/date'
import { dueReminders, eventTime, nextReminders } from '@/lib/planner/reminders'
import type { PlannerEvent } from '@/lib/planner/types'

const CHECKED_KEY = 'cozyquest-reminders-checked'
// Reminders missed while the app was closed are still shown for this long.
const CATCH_UP = 12 * 60 * 60_000

function toNotice(event: PlannerEvent, at: number): Notice {
  const relative = formatRelativeDay(event.date, toISODate(new Date(at)))
  const day = relative === 'Today' || relative === 'Tomorrow' ? relative
    : formatDate(event.date, { weekday: 'long', month: 'short', day: 'numeric' })
  return { id: `${event.id}-${event.date}`, title: event.title, body: [day, eventTime(event), event.location].filter(Boolean).join(' · ') }
}

/** Sends a notification when a reminder is due. */
export function ReminderWatcher() {
  const { events, preferences } = usePlanner()
  const enabled = preferences.notifications !== false
  const { focusing } = useFocus()
  // Held reminders are found by the first check after the round.
  const held = focusing && !!preferences.focusMode?.quiet
  const latest = useRef({ events, enabled, held })
  useEffect(() => { latest.current = { events, enabled, held } }, [events, enabled, held])

  useEffect(() => {
    const check = () => {
      if (latest.current.held) return
      const now = Date.now()
      // Shared by all tabs, so each reminder is shown only once.
      const last = Number(window.localStorage.getItem(CHECKED_KEY)) || now
      window.localStorage.setItem(CHECKED_KEY, String(now))
      if (!latest.current.enabled) return
      for (const event of dueReminders(latest.current.events, Math.max(last, now - CATCH_UP), now)) notify(toNotice(event, now))
    }
    check()
    const timer = window.setInterval(check, 5000)
    window.addEventListener('focus', check)
    return () => {
      window.clearInterval(timer)
      window.removeEventListener('focus', check)
    }
  }, [])

  const schedule = useCallback(() => scheduleReminders(enabled
    ? nextReminders(events, Date.now(), IOS_REMINDERS).map(({ event, at }) => ({ ...toNotice(event, at), at }))
    : []), [events, enabled])
  useEffect(() => {
    schedule()
    window.addEventListener(NOTIFY_ALLOWED_EVENT, schedule)
    return () => window.removeEventListener(NOTIFY_ALLOWED_EVENT, schedule)
  }, [schedule])
  return null
}

const CARD = 'pointer-events-auto flex items-start gap-3 rounded-2xl border bg-card p-3.5 text-card-foreground shadow-lg'

/** Messages above the page: due reminders, focus changes, and a backup that needs attention. */
export function Notices() {
  const { status, folder, resume } = useBackup()
  const [notices, setNotices] = useState<Notice[]>([])
  const [later, setLater] = useState(false)
  useEffect(() => {
    const add = (event: Event) => {
      const notice = (event as CustomEvent<Notice>).detail
      setNotices((list) => [...list.filter(({ id }) => id !== notice.id), notice].slice(-4))
    }
    window.addEventListener(NOTICE_EVENT, add)
    return () => window.removeEventListener(NOTICE_EVENT, add)
  }, [])
  const paused = status === 'paused'

  return (
    <div role="region" aria-label="Notifications" aria-live="polite"
      className="pointer-events-none fixed inset-x-4 bottom-24 z-[60] ml-auto grid max-w-sm gap-2 lg:right-6 lg:bottom-6">
      {(paused || status === 'error') && !later && (
        <div className={CARD}>
          <FolderSync className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" />
          <div className="min-w-0 flex-1">
            <p className="font-bold">{paused ? 'Backup is paused' : 'Backup is not working'}</p>
            <p className="text-sm text-muted-foreground">
              {paused ? `Allow access to “${folder}” to keep saving your changes there.` : `“${folder}” could not be written to.`}
            </p>
            <div className="mt-2 flex gap-2">
              <Button size="sm" onClick={() => void resume().catch((e) => console.warn('Could not resume backup', e))}>{paused ? 'Resume' : 'Try again'}</Button>
              <Button size="sm" variant="ghost" onClick={() => setLater(true)}>Later</Button>
            </div>
          </div>
        </div>
      )}
      {notices.map(({ id, title, body }) => (
        <div key={id} className={CARD}>
          <BellRing className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" />
          <div className="min-w-0 flex-1">
            <p className="font-bold break-words">{title}</p>
            <p className="text-sm text-muted-foreground">{body}</p>
          </div>
          <Button size="icon-sm" variant="ghost" aria-label={`Dismiss: ${title}`}
            onClick={() => setNotices((list) => list.filter((notice) => notice.id !== id))}><X aria-hidden="true" /></Button>
        </div>
      ))}
    </div>
  )
}
