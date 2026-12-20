import { Capacitor } from '@capacitor/core'
import type { BackupFolder } from './backup'

interface BackupBridge extends BackupFolder { open(): Promise<void> }
interface Handle extends FileSystemDirectoryHandle {
  values(): AsyncIterable<FileSystemHandle>
  queryPermission(options: { mode: 'readwrite' }): Promise<PermissionState>
  requestPermission(options: { mode: 'readwrite' }): Promise<PermissionState>
}
declare global {
  interface Window {
    cozyBackup?: BackupBridge
    showDirectoryPicker?(options: { id: string; mode: 'readwrite'; startIn: 'documents' }): Promise<FileSystemDirectoryHandle>
  }
}

export interface FoundFolder { folder: BackupFolder; label: string }

function iosFolder(): BackupFolder {
  const files = () => import('@capacitor/filesystem')
  return {
    async list() {
      const { Filesystem, Directory } = await files()
      return (await Filesystem.readdir({ path: '', directory: Directory.Documents })).files.map(({ name }) => name)
    },
    async read(path) {
      if (!(await this.list()).includes(path)) return null
      const { Filesystem, Directory, Encoding } = await files()
      return String((await Filesystem.readFile({ path, directory: Directory.Documents, encoding: Encoding.UTF8 })).data)
    },
    async write(path, data) {
      const { Filesystem, Directory, Encoding } = await files()
      await Filesystem.writeFile({ path, data, directory: Directory.Documents, encoding: Encoding.UTF8 })
    },
    async remove(path) {
      const { Filesystem, Directory } = await files()
      await Filesystem.deleteFile({ path, directory: Directory.Documents })
    },
  }
}

/** The apps have a fixed folder and need no setup. */
export function nativeFolder(): FoundFolder | null {
  if (window.cozyBackup) return { folder: window.cozyBackup, label: 'Documents\\CozyQuest' }
  if (Capacitor.getPlatform() === 'ios') return { folder: iosFolder(), label: 'Files › On My iPhone › CozyQuest' }
  return null
}

const webFolder = (handle: Handle): FoundFolder => ({
  label: handle.name,
  folder: {
    async read(name) {
      try { return await (await (await handle.getFileHandle(name)).getFile()).text() }
      catch (e) {
        if (e instanceof DOMException && e.name === 'NotFoundError') {
          // A missing file is normal. A missing folder is not.
          for await (const _ of handle.values()) break
          return null
        }
        throw e
      }
    },
    async write(name, text) {
      // The browser swaps the file in only once it is complete.
      const file = await (await handle.getFileHandle(name, { create: true })).createWritable()
      await file.write(text)
      await file.close()
    },
    async list() {
      const names: string[] = []
      for await (const entry of handle.values()) if (entry.kind === 'file') names.push(entry.name)
      return names
    },
    remove: (name) => handle.removeEntry(name),
  },
})

// Folder handles can only be kept in IndexedDB.
function stored<T>(mode: IDBTransactionMode, action: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open('cozyquest-backup', 1)
    open.onupgradeneeded = () => open.result.createObjectStore('folder')
    open.onerror = () => reject(open.error)
    open.onsuccess = () => {
      const request = action(open.result.transaction('folder', mode).objectStore('folder'))
      request.onsuccess = () => { resolve(request.result); open.result.close() }
      request.onerror = () => { reject(request.error); open.result.close() }
    }
  })
}

const MODE = { mode: 'readwrite' } as const
export const canPickFolder = () => typeof window.showDirectoryPicker === 'function'

/** The folder chosen before. Browsers may want a click before it can be used again. */
export async function savedFolder(): Promise<(FoundFolder & { allowed: boolean }) | null> {
  const handle = await stored<Handle | undefined>('readonly', (store) => store.get('current'))
  return handle ? { ...webFolder(handle), allowed: (await handle.queryPermission(MODE)) === 'granted' } : null
}

export async function allowSavedFolder() {
  const handle = await stored<Handle | undefined>('readonly', (store) => store.get('current'))
  return !!handle && (await handle.requestPermission(MODE)) === 'granted'
}

/** Returns null when the user closes the picker. */
export async function pickFolder(): Promise<(FoundFolder & { remember: () => Promise<unknown> }) | null> {
  try {
    const handle = await window.showDirectoryPicker!({ id: 'cozyquest-backup', ...MODE, startIn: 'documents' }) as Handle
    return { ...webFolder(handle), remember: () => stored('readwrite', (store) => store.put(handle, 'current')) }
  } catch (e) {
    if (e instanceof DOMException && e.name === 'AbortError') return null
    throw e
  }
}

export const forgetFolder = () => stored('readwrite', (store) => store.delete('current'))
