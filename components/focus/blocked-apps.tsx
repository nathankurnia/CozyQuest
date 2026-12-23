'use client'

import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import type { BlockedApp } from '@/lib/planner/types'
import './focus-provider'

/** Only the Windows app can see and minimize other apps. */
export function BlockedApps({ value, onChange }: { value: BlockedApp[]; onChange: (apps: BlockedApp[]) => void }) {
  const [available, setAvailable] = useState(false)
  const [open, setOpen] = useState<BlockedApp[] | null>(null)
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  useEffect(() => setAvailable(!!window.cozyBlocker), [])
  if (!available) return null

  const isBlocked = (app: BlockedApp) => value.some((b) => b.name === app.name)
  const shown = [...value, ...(open ?? []).filter((app) => !isBlocked(app))]
  return (
    <fieldset className="grid gap-2">
      <legend className="font-semibold">Block apps while you focus</legend>
      <p className="text-xs text-muted-foreground">Chosen apps are minimized when you open them, never closed. Breaks and pauses unblock them.</p>
      {shown.map((app) => (
        <label key={app.name} className="flex min-w-0 items-center gap-3">
          <input type="checkbox" className="size-4 shrink-0 accent-primary" checked={isBlocked(app)}
            onChange={(event) => onChange(event.target.checked ? [...value, app] : value.filter((b) => b.name !== app.name))} />
          <span className="truncate">{app.label}</span>
        </label>
      ))}
      {open && !shown.length && <p className="text-muted-foreground">No other apps are open.</p>}
      <Button type="button" size="sm" variant="outline" className="w-fit" disabled={busy} onClick={async () => {
        setBusy(true)
        setFailed(false)
        try { setOpen(await window.cozyBlocker!.apps()) } catch { setFailed(true) }
        setBusy(false)
      }}>{busy ? 'Looking…' : open ? 'Refresh open apps' : 'Choose from open apps'}</Button>
      {failed && <p role="alert" className="text-destructive">Could not list the open apps. Please try again.</p>}
    </fieldset>
  )
}
