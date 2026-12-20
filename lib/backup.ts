import { toISODate } from './planner/date'
import type { PlannerData } from './planner/types'

/** Always the current state. */
export const LATEST = 'cozyquest-backup.json'
/** The state from just before the last restore or clean-up. */
export const PREVIOUS = 'cozyquest-backup-previous.json'
const DATED = /^cozyquest-backup-\d{4}-\d{2}-\d{2}\.json$/
const DAYS_KEPT = 14

export interface BackupFolder {
  read(name: string): Promise<string | null>
  write(name: string, text: string): Promise<void>
  list(): Promise<string[]>
  remove(name: string): Promise<void>
}

/** Holds the planner and game. Spotify sign-ins are left out on purpose. */
export interface Backup {
  app: 'cozyquest'
  version: 1
  savedAt: string
  planner: PlannerData
  game?: unknown
}

const isObject = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value)
const hasText = (value: unknown, keys: string[]) => isObject(value) && keys.every((key) => typeof value[key] === 'string')

/** Returns null until setup is finished, so an empty planner never replaces a good backup. */
export function makeBackup(planner: string | null, game: string | null, now: Date): Backup | null {
  if (!planner) return null
  const data = JSON.parse(planner) as PlannerData
  if (!data.preferences?.profileComplete) return null
  return { app: 'cozyquest', version: 1, savedAt: now.toISOString(), planner: data, ...(game && { game: JSON.parse(game) }) }
}

/** Throws an error with a message for the user. */
export function parseBackup(text: string): Backup {
  let data: unknown
  try { data = JSON.parse(text) } catch { throw new Error('This file is not a CozyQuest backup.') }
  if (!isObject(data) || data.app !== 'cozyquest' || !isObject(data.planner)) throw new Error('This file is not a CozyQuest backup.')
  if (data.version !== 1) throw new Error('This backup was made by a newer version of CozyQuest.')
  const { events, tasks, preferences } = data.planner
  if (!Array.isArray(events) || !Array.isArray(tasks) || !isObject(preferences) || Number.isNaN(Date.parse(String(data.savedAt)))
    || !events.every((event) => hasText(event, ['id', 'title', 'date', 'start', 'end', 'categoryId']))
    || !tasks.every((task) => hasText(task, ['id', 'title', 'dueDate', 'categoryId']))
    || (data.game !== undefined && (!isObject(data.game) || data.game.version !== 1))) throw new Error('This backup is damaged.')
  return data as unknown as Backup
}

export async function readBackup(folder: BackupFolder): Promise<Backup | null> {
  const text = await folder.read(LATEST)
  if (!text) return null
  try { return parseBackup(text) } catch { return null }
}

export const sameContent = (a: Backup, b: Backup) =>
  JSON.stringify([a.planner, a.game]) === JSON.stringify([b.planner, b.game])

/** Updates the latest backup. The last state of each earlier day stays as a dated copy. */
export async function saveBackup(folder: BackupFolder, backup: Backup) {
  const old = await readBackup(folder)
  if (old && sameContent(old, backup)) return
  const day = old && toISODate(new Date(old.savedAt))
  if (old && day !== toISODate(new Date(backup.savedAt))) {
    await folder.write(`cozyquest-backup-${day}.json`, JSON.stringify(old))
    const dated = (await folder.list()).filter((name) => DATED.test(name)).sort()
    for (const name of dated.slice(0, -DAYS_KEPT)) await folder.remove(name)
  }
  await folder.write(LATEST, JSON.stringify(backup))
}
