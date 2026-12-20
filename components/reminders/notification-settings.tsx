'use client'

import { useEffect, useState } from 'react'
import { Bell, BellRing } from 'lucide-react'
import { PlannerCard } from '@/components/planner/planner-card'
import { usePlanner } from '@/components/planner/planner-provider'
import { Button } from '@/components/ui/button'
import { NOTIFY_ALLOWED_EVENT, askNotifyPermission, notifyPermission, type NotifyPermission } from '@/lib/notify'

/** Offers system notifications until the user has decided. */
export function AllowNotifications({ explain = false }: { explain?: boolean }) {
  const { preferences } = usePlanner()
  const [permission, setPermission] = useState<NotifyPermission | null>(null)
  useEffect(() => { notifyPermission().then(setPermission).catch(() => setPermission('unsupported')) }, [])

  if (preferences.notifications === false || permission === null) return null
  if (permission === 'default') return (
    <div className="flex flex-wrap items-center gap-3 rounded-2xl border bg-card p-3.5">
      <p className="min-w-0 flex-1 basis-52 text-sm">Allow notifications to see reminders while you use other apps.</p>
      <Button className="rounded-xl font-bold" onClick={async () => {
        const next = await askNotifyPermission()
        setPermission(next)
        if (next === 'granted') window.dispatchEvent(new Event(NOTIFY_ALLOWED_EVENT))
      }}><BellRing aria-hidden="true" /> Allow notifications</Button>
    </div>
  )
  if (!explain) return null
  return (
    <p className="text-sm text-muted-foreground">
      {permission === 'granted' ? 'System notifications are allowed.'
        : permission === 'denied' ? 'System notifications are blocked in your browser or device settings. Reminders still appear inside CozyQuest.'
          : 'Reminders appear inside CozyQuest.'}
    </p>
  )
}

export function NotificationSettings() {
  const { preferences, updatePreferences } = usePlanner()
  const [failed, setFailed] = useState(false)
  return (
    <PlannerCard title="Notifications" icon={Bell} description="For event reminders and the focus timer.">
      <label className="mb-3 flex items-center gap-3 text-sm font-bold text-foreground">
        <input type="checkbox" className="size-5 accent-primary" checked={preferences.notifications !== false} onChange={async (event) => {
          setFailed(false)
          try { await updatePreferences({ notifications: event.target.checked }) } catch { setFailed(true) }
        }} />
        Show notifications
      </label>
      <AllowNotifications explain />
      <p className="mt-2 text-xs text-muted-foreground">On a computer, keep CozyQuest open or minimized to get them.</p>
      {failed && <p role="alert">Could not save. Please try again.</p>}
    </PlannerCard>
  )
}
