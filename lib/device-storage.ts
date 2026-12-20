import { Capacitor } from '@capacitor/core'
interface StorageBridge {
  read(key: string): Promise<string | null>
  write(key: string, value: string): Promise<void>
}
declare global { interface Window { cozyStorage?: StorageBridge } }

async function openIOS() {
  const { CapacitorSQLite, SQLiteConnection } = await import('@capacitor-community/sqlite')
  const sqlite = new SQLiteConnection(CapacitorSQLite)
  const db = await sqlite.createConnection('planner', false, 'no-encryption', 1, false)
  await db.open()
  await db.execute('CREATE TABLE IF NOT EXISTS state (key TEXT PRIMARY KEY, value TEXT NOT NULL)')
  return db
}
let ios: ReturnType<typeof openIOS> | undefined
function database() {
  return ios ??= openIOS().catch(error => { ios = undefined; throw error })
}
export async function readState(key: string): Promise<string | null> {
  if (window.cozyStorage) return window.cozyStorage.read(key)
  if (Capacitor.getPlatform() === 'ios') {
    const result = await (await database()).query('SELECT value FROM state WHERE key=?', [key])
    return result.values?.[0]?.value ?? null
  }
  return window.localStorage.getItem(key)
}
/** Sent on window after each save, with the key as detail. */
export const SAVED_EVENT = 'cozyquest:saved'

let pending = Promise.resolve()
export function writeState(key: string, value: string): Promise<void> {
  const save = async () => {
    if (window.cozyStorage) return window.cozyStorage.write(key, value)
    if (Capacitor.getPlatform() === 'ios') {
      await (await database()).run('INSERT INTO state(key,value) VALUES (?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value', [key,value])
    } else window.localStorage.setItem(key,value)
  }
  const announce = () => { window.dispatchEvent(new CustomEvent(SAVED_EVENT, { detail: key })) }
  pending = pending.catch(() => {}).then(save).then(announce)
  return pending
}

