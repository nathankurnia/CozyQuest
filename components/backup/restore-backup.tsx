'use client'

import { useRef, useState } from 'react'
import { FolderInput } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { parseBackup, type Backup } from '@/lib/backup'
import { useBackup } from './backup-provider'

const when = (iso: string) => new Date(iso).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' })
const count = (items: unknown[], name: string) => `${items.length} ${name}${items.length === 1 ? '' : 's'}`

export function RestoreBackup({ variant = 'outline' }: { variant?: 'outline' | 'ghost' }) {
  const { restore } = useBackup()
  const input = useRef<HTMLInputElement>(null)
  const [chosen, setChosen] = useState<Backup | null>(null)
  const [error, setError] = useState('')

  async function read(file?: File) {
    if (!file) return
    setError('')
    try { setChosen(parseBackup(await file.text())) }
    catch (e) { setError(e instanceof Error ? e.message : 'This file could not be read.') }
  }

  return (
    <>
      <Button type="button" variant={variant} className="rounded-xl font-bold" onClick={() => input.current?.click()}>
        <FolderInput aria-hidden="true" /> Restore a backup
      </Button>
      <input ref={input} type="file" accept=".json,application/json" aria-label="Backup file" hidden onChange={(event) => {
        void read(event.target.files?.[0])
        event.target.value = ''
      }} />
      {error && <p role="alert" className="w-full text-sm font-semibold text-destructive">{error}</p>}
      <Choice backup={chosen} title="Restore this backup?" keep="Cancel" onKeep={() => setChosen(null)} onRestore={restore}>
        It replaces everything in your planner now.
      </Choice>
    </>
  )
}

/** Asks what to do with a backup that was already in the folder. */
export function FoundBackup() {
  const { found, restore, replaceFound, native } = useBackup()
  return (
    <Choice backup={found} title="We found your backup" keep={native ? 'Start fresh' : 'Keep what I have now'} onKeep={replaceFound} onRestore={restore}>
      {native ? 'Restore it, or start fresh.' : 'Restore it, or keep your current planner and back that up instead.'}
    </Choice>
  )
}

function Choice({ backup, title, keep, onKeep, onRestore, children }: {
  backup: Backup | null
  title: string
  keep: string
  onKeep: () => void | Promise<void>
  onRestore: (backup: Backup) => Promise<void>
  children: React.ReactNode
}) {
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const decide = async () => {
    try { await onKeep() } catch (e) { console.warn('Backup choice failed', e) }
  }
  return (
    <Dialog open={!!backup} onOpenChange={(open) => { if (!open && !busy) void decide() }} disablePointerDismissal>
      <DialogContent showCloseButton={false} className="rounded-3xl bg-card p-6 sm:max-w-sm">
        <DialogHeader>
          <DialogTitle className="text-xl font-extrabold">{title}</DialogTitle>
          <DialogDescription>
            {backup && `Saved ${when(backup.savedAt)}, with ${count(backup.planner.events, 'event')} and ${count(backup.planner.tasks, 'task')}. `}{children}
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-2">
          <Button type="button" size="lg" disabled={busy} onClick={async () => {
            setBusy(true)
            setFailed(false)
            try { await onRestore(backup!) } catch (e) { console.warn('Restore failed', e); setFailed(true); setBusy(false) }
          }}>{busy ? 'Restoring…' : 'Restore'}</Button>
          <Button type="button" size="lg" variant="outline" disabled={busy} onClick={decide}>{keep}</Button>
        </div>
        {failed && <p role="alert" className="text-sm font-semibold text-destructive">The backup could not be restored. Please try again.</p>}
      </DialogContent>
    </Dialog>
  )
}
