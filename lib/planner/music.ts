import type { CategoryId, PlaylistPick, Preferences } from './types'

export const PERIODS = ['morning', 'day', 'night'] as const
export type Period = (typeof PERIODS)[number]

/** The time of day the planner shows, which the appearance setting can override. */
export function periodOf(appearance: Preferences['appearance'], now = new Date()): Period {
  const hour = now.getHours()
  const local = hour < 4 || hour >= 18 ? 'night' : hour < 10 ? 'morning' : 'day'
  if (appearance === 'dark') return 'night'
  return appearance === 'light' && local === 'night' ? 'day' : local
}

/** The playlist for the theme and time of day on screen. */
export function scenePlaylist(preferences: Preferences, now = new Date()): PlaylistPick | undefined {
  return preferences.music?.scenes?.[`${preferences.theme ?? 'forest'}-${periodOf(preferences.appearance, now)}`]
}

/** The most specific choice wins: category, then the focus playlist, then the current scene. */
export function focusPlaylist(preferences: Preferences, category?: CategoryId, now = new Date()): PlaylistPick | undefined {
  const { music } = preferences
  return (category ? music?.categories?.[category] : undefined) ?? music?.focus ?? scenePlaylist(preferences, now)
}
