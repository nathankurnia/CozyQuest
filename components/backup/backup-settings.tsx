'use client'

import { useState } from 'react'
import { Download, FolderOpen, FolderSync, HardDriveDownload } from 'lucide-react'
import { PlannerCard } from '@/components/planner/planner-card'
import { Button } from '@/components/ui/button'
import { useBackup } from './backup-provider'
import { RestoreBackup } from './restore-backup'

export function BackupSettings() {
  const { status, native, folder, savedAt, choose, resume, disconnect, download } = useBackup()
  const [failed, setFailed] = useState(false)
  const run = (action: () => Promise<void>) => async () => {
    setFailed(false)
    try { await action() } catch (e) { console.warn('Backup action failed', e); setFailed(true) }
  }
  const time = savedAt && new Date(savedAt).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', second: '2-digit' })
  const connected = status === 'on' || status === 'paused' || status === 'error'

  return (
    <PlannerCard title="Backup" icon={HardDriveDownload} description="Every change is copied to a file on this device.">
      <p role="status" className="mb-3 text-sm">
        {status === 'on' && <><strong>On.</strong> Saving to <span className="break-all">{folder}</span>.{time && ` Last backup at ${time}.`}</>}
        {status === 'off' && 'Choose a folder, for example a new “CozyQuest” folder in Documents. Every change is then saved there automatically.'}
        {status === 'paused' && <><strong>Paused.</strong> Your browser needs your permission to use “{folder}” again.</>}
        {status === 'error' && <><strong>Not working.</strong> “{folder}” could not be written to. Check that it still exists and has space.</>}
        {status === 'unsupported' && 'This browser cannot save to a folder by itself. Download a backup now and then, or use Chrome, Edge or the Windows app.'}
      </p>
      <div className="flex flex-wrap gap-2">
        {status === 'off' && <Button className="rounded-xl font-bold" onClick={run(choose)}><FolderSync /> Turn on automatic backup</Button>}
        {(status === 'paused' || status === 'error') && (
          <Button className="rounded-xl font-bold" onClick={run(resume)}><FolderSync /> {status === 'paused' ? 'Resume backup' : 'Try again'}</Button>
        )}
        {!native && connected && <>
          <Button variant="outline" className="rounded-xl font-bold" onClick={run(choose)}>Change folder</Button>
          <Button variant="outline" className="rounded-xl font-bold" onClick={run(disconnect)}>Turn off</Button>
        </>}
        {native && window.cozyBackup && (
          <Button variant="outline" className="rounded-xl font-bold" onClick={run(() => window.cozyBackup!.open())}><FolderOpen /> Open folder</Button>
        )}
        {!native && <Button variant="outline" className="rounded-xl font-bold" onClick={run(download)}><Download /> Download a copy</Button>}
        <RestoreBackup />
      </div>
      {failed && <p role="alert" className="mt-2 text-sm font-semibold text-destructive">That did not work. Please try again.</p>}
      <p className="mt-3 text-xs text-muted-foreground">Automatic backup also keeps dated copies of the last 14 days with changes. Your Spotify sign-in is not included.</p>
    </PlannerCard>
  )
}
