'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { usePlanner } from '@/components/planner/planner-provider'
import { LATEST, PREVIOUS, makeBackup, readBackup, sameContent, saveBackup, type Backup, type BackupFolder } from '@/lib/backup'
import { allowSavedFolder, canPickFolder, forgetFolder, nativeFolder, pickFolder, savedFolder } from '@/lib/backup-folder'
import { SAVED_EVENT, readState, writeState } from '@/lib/device-storage'

const PLANNER = 'cozyquest-planner-v1'
const GAME = 'cozyquest-game-v1'

/** `paused`: the browser wants a click before the folder can be used again. */
type Status = 'starting' | 'unsupported' | 'off' | 'paused' | 'on' | 'error'

interface BackupContextValue {
  status: Status
  /** Whether this is an app with a fixed backup folder. */
  native: boolean
  folder: string
  savedAt: string | null
  /** A backup that was already in the folder, waiting for the user to restore or replace it. */
  found: Backup | null
  choose: () => Promise<void>
  resume: () => Promise<void>
  /** Keeps the planner as it is and backs it up over the one found. */
  replaceFound: () => Promise<void>
  disconnect: () => Promise<void>
  /** Keeps a copy of the current state, before something large is removed. */
  keepCopy: () => Promise<void>
  restore: (backup: Backup) => Promise<void>
  download: () => Promise<void>
}
const BackupContext = createContext<BackupContextValue | null>(null)

const current = async () => makeBackup(await readState(PLANNER), await readState(GAME), new Date())

/** Copies every saved change to a file on this computer or phone. */
export function BackupProvider({ children }: { children: React.ReactNode }) {
  const { preferences, isLoading } = usePlanner()
  const isNew = !isLoading && !preferences.profileComplete
  const [status, setStatus] = useState<Status>('starting')
  const [native, setNative] = useState(false)
  const [label, setLabel] = useState('')
  const [savedAt, setSavedAt] = useState<string | null>(null)
  const [found, setFound] = useState<Backup | null>(null)
  const folder = useRef<BackupFolder | null>(null)
  const offered = useRef<{ folder: BackupFolder; label: string; remember: () => Promise<unknown> } | null>(null)
  const queue = useRef<Promise<void>>(Promise.resolve())

  /** Runs after any backup still being written. */
  const backUp = useCallback(() => {
    queue.current = queue.current.then(async () => {
      if (!folder.current) return
      try {
        const backup = await current()
        if (!backup) return
        await saveBackup(folder.current, backup)
        setSavedAt(backup.savedAt)
        setStatus('on')
      } catch (e) {
        console.warn('Backup failed', e)
        setStatus(e instanceof DOMException && e.name === 'NotAllowedError' ? 'paused' : 'error')
      }
    })
    return queue.current
  }, [])

  const use = useCallback(async (next: { folder: BackupFolder; label: string }) => {
    folder.current = next.folder
    setLabel(next.label)
    setStatus('on')
    await backUp()
  }, [backUp])

  useEffect(() => {
    const start = async () => {
      const device = nativeFolder()
      if (device) {
        setNative(true)
        return use(device)
      }
      if (!canPickFolder()) return setStatus('unsupported')
      const saved = await savedFolder()
      if (!saved) return setStatus('off')
      if (saved.allowed) return use(saved)
      setLabel(saved.label)
      setStatus('paused')
    }
    start().catch((e) => { console.warn('Could not open the backup folder', e); setStatus('off') })
  }, [use])

  // Every save on this device sends an event. Saves that follow each other closely share one backup.
  useEffect(() => {
    let timer: number | undefined
    const flush = () => {
      if (timer === undefined) return
      window.clearTimeout(timer)
      timer = undefined
      void backUp()
    }
    const saved = (event: Event) => {
      const key = (event as CustomEvent<string>).detail
      if (key !== PLANNER && key !== GAME) return
      window.clearTimeout(timer)
      timer = window.setTimeout(flush, 300)
    }
    window.addEventListener(SAVED_EVENT, saved)
    document.addEventListener('visibilitychange', flush)
    window.addEventListener('pagehide', flush)
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener(SAVED_EVENT, saved)
      document.removeEventListener('visibilitychange', flush)
      window.removeEventListener('pagehide', flush)
    }
  }, [backUp])

  // A reinstalled app starts empty while the old backup is still in its folder.
  useEffect(() => {
    if (!isNew || !native || !folder.current) return
    const device = folder.current
    void readBackup(device).then(async (old) => {
      if (!old) return
      await device.write(PREVIOUS, JSON.stringify(old))
      setFound(old)
    }).catch((e) => console.warn('Could not read the old backup', e))
  }, [isNew, native])

  const value = useMemo<BackupContextValue>(() => {
    const copyTo = async (target: BackupFolder | null) => {
      await queue.current
      const backup = target && await current()
      if (backup) await target.write(PREVIOUS, JSON.stringify(backup))
    }
    return {
      status, native, folder: label, savedAt, found,
      keepCopy: () => copyTo(folder.current),
      choose: async () => {
        const picked = await pickFolder()
        if (!picked) return
        const old = await readBackup(picked.folder)
        const now = await current()
        if (old && (!now || !sameContent(old, now))) {
          offered.current = picked
          return setFound(old)
        }
        await picked.remember()
        await use(picked)
      },
      resume: async () => {
        if (native) return backUp()
        if (!await allowSavedFolder()) return
        const saved = await savedFolder()
        if (saved) await use(saved)
      },
      replaceFound: async () => {
        const picked = offered.current
        offered.current = null
        setFound(null)
        if (!picked) return
        const old = await picked.folder.read(LATEST)
        if (old) await picked.folder.write(PREVIOUS, old)
        await picked.remember()
        await use(picked)
      },
      disconnect: async () => {
        await forgetFolder()
        folder.current = null
        setSavedAt(null)
        setStatus('off')
      },
      restore: async (backup) => {
        await copyTo(offered.current?.folder ?? folder.current)
        await offered.current?.remember()
        // Nothing may write over the restored state before the app starts again.
        folder.current = null
        await writeState(PLANNER, JSON.stringify(backup.planner))
        if (backup.game) await writeState(GAME, JSON.stringify(backup.game))
        window.location.reload()
      },
      download: async () => {
        const backup = await current()
        if (!backup) return
        const link = document.createElement('a')
        link.href = URL.createObjectURL(new Blob([JSON.stringify(backup)], { type: 'application/json' }))
        link.download = LATEST
        link.click()
        window.setTimeout(() => URL.revokeObjectURL(link.href), 10_000)
      },
    }
  }, [backUp, found, label, native, savedAt, status, use])

  return <BackupContext.Provider value={value}>{children}</BackupContext.Provider>
}

export function useBackup() {
  const value = useContext(BackupContext)
  if (!value) throw new Error('useBackup must be used within a BackupProvider')
  return value
}
