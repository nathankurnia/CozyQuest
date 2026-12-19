'use client'

import { themes } from '@/components/app-shell/theme-button'
import { useState } from 'react'
import { useGame } from '@/components/game/game-provider'
import { PlannerCard } from '@/components/planner/planner-card'
import { usePlanner } from '@/components/planner/planner-provider'
import { Button } from '@/components/ui/button'
import { ProfileForm } from '@/components/planner/profile-form'
import { SpotifySettings } from '@/components/spotify/spotify-settings'

export function SettingsPanel() {
  const [saving, setSaving] = useState(false)
  const [failed, setFailed] = useState(false)
  const { preferences, updatePreferences, categories, resetDemo, clearAll } = usePlanner()
  const {game,setEnabled}=useGame()

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
      <PlannerCard title="Theme" className="lg:col-span-2">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {themes.map(([theme, title, image]) => (
            <button key={theme} type="button" disabled={saving}
              aria-pressed={(preferences.theme ?? 'forest') === theme}
              className="overflow-hidden rounded-xl border-2 text-sm font-bold aria-pressed:border-primary aria-pressed:bg-muted"
              onClick={async () => {
                setSaving(true)
                setFailed(false)
                try { await updatePreferences({ theme }) }
                catch { setFailed(true) }
                finally { setSaving(false) }
              }}>
              <img src={image} alt="" className="h-20 w-full object-cover object-right sm:h-28" />
              <span className="block p-2">{title}</span>
            </button>
          ))}
        </div>
        {failed && <p role="alert">Could not save your theme. Please try again.</p>}
      </PlannerCard>
      <PlannerCard title="Profile"><ProfileForm /></PlannerCard>

      <PlannerCard title="Administration"><a className="font-semibold underline" href="/admin/">Open admin panel</a></PlannerCard>

      <PlannerCard title="Categories">
        <p className="mt-1 text-sm">{categories.map((c) => c.label).join(', ')}</p>
      </PlannerCard>

      <PlannerCard title="Cozy game" description="Earn rewards for completing tasks.">
        <label className="flex items-center gap-3 text-sm font-bold text-[#46634c]">
          <input type="checkbox" checked={game.enabled} onChange={(e)=>setEnabled(e.target.checked)} className="size-5 accent-[#496c50]" />
          Enable productivity rewards
        </label>
        <p className="mt-2 text-xs text-muted-foreground">Turning this off pauses task rewards without deleting your room or earned furniture.</p>
      </PlannerCard>

      <SpotifySettings />

      <PlannerCard
        title="Data"
        description="Your planner is saved on this device."
        className="lg:col-span-2"
      >
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" className="rounded-xl font-bold" onClick={resetDemo}>
            Restore sample data
          </Button>
          <Button
            variant="destructive"
            className="rounded-xl font-bold"
            onClick={() => {
              if (window.confirm('Remove all events and tasks? This cannot be undone.')) clearAll()
            }}
          >
            Clear all events &amp; tasks
          </Button>
        </div>
      </PlannerCard>
    </div>
  )
}
