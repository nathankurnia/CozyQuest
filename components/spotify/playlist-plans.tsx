'use client'

import { useState } from 'react'
import { Sprout } from 'lucide-react'
import { themes } from '@/components/app-shell/theme-button'
import { PlannerCard } from '@/components/planner/planner-card'
import { usePlanner } from '@/components/planner/planner-provider'
import { PERIODS } from '@/lib/planner/music'
import type { MusicPreferences } from '@/lib/planner/types'
import { PlaylistSelect, usePlaylistChoices } from './playlist-select'

const PERIOD_LABEL = { morning: 'Morning', day: 'Day', night: 'Night' }
const ROW = 'grid grid-cols-[6.5rem_minmax(0,1fr)] items-center gap-2 text-sm font-semibold'

export function PlaylistPlans() {
  const { preferences, categories, updatePreferences } = usePlanner()
  const { error } = usePlaylistChoices()
  const [theme, setTheme] = useState<string>(preferences.theme ?? 'forest')
  const [failed, setFailed] = useState(false)
  const music = preferences.music ?? {}

  async function save(patch: MusicPreferences) {
    setFailed(false)
    try { await updatePreferences({ music: { ...music, ...patch } }) } catch { setFailed(true) }
  }

  return (
    <PlannerCard title="Playlists for your plans" icon={Sprout}
      description="Focus sessions use the category first, then your focus playlist, then the theme.">
      <div className="grid gap-6 md:grid-cols-2">
        <section aria-labelledby="category-playlists">
          <h3 id="category-playlists" className="mb-2 font-semibold">By category</h3>
          <div className="grid gap-2">
            {categories.map(({ id, label }) => (
              <label key={id} className={ROW}>
                <span className="truncate" title={label}>{label}</span>
                <PlaylistSelect empty="No playlist" value={music.categories?.[id]}
                  onChange={(pick) => save({ categories: { ...music.categories, [id]: pick } })} />
              </label>
            ))}
          </div>
        </section>
        <section aria-labelledby="scene-playlists">
          <h3 id="scene-playlists" className="mb-2 font-semibold">By theme and time of day</h3>
          <div className="grid gap-2">
            <label className={ROW}>
              Theme
              <select value={theme} onChange={(event) => setTheme(event.target.value)}
                className="h-9 w-full min-w-0 rounded-lg border border-input bg-card px-2 text-sm font-normal">
                {themes.map(([id, title]) => <option key={id} value={id}>{title}</option>)}
              </select>
            </label>
            {PERIODS.map((period) => {
              const key = `${theme}-${period}`
              return (
                <label key={key} className={ROW}>
                  {PERIOD_LABEL[period]}
                  <PlaylistSelect empty="No playlist" value={music.scenes?.[key]}
                    onChange={(pick) => {
                      const { [key]: _, ...scenes } = music.scenes ?? {}
                      return save({ scenes: pick ? { ...scenes, [key]: pick } : scenes })
                    }} />
                </label>
              )
            })}
          </div>
          <p className="mt-2 text-xs text-muted-foreground">The playlist for the scene on screen gets its own button in the player.</p>
        </section>
      </div>
      {error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}
      {failed && <p role="alert" className="mt-3 text-sm text-destructive">Could not save your playlists. Please try again.</p>}
    </PlannerCard>
  )
}
