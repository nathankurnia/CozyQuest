'use client'

import { Brush, Database, Palette, Shield, Sprout, UserRound } from 'lucide-react'
import { Appearance, themes } from '@/components/app-shell/theme-button'
import { useEffect, useRef, useState } from 'react'
import { useBackup } from '@/components/backup/backup-provider'
import { BackupSettings } from '@/components/backup/backup-settings'
import { useGame } from '@/components/game/game-provider'
import { PlannerCard } from '@/components/planner/planner-card'
import { usePlanner } from '@/components/planner/planner-provider'
import { GmailSettings } from '@/components/mail/mail-box'
import { NotificationSettings } from '@/components/reminders/notification-settings'
import { Button } from '@/components/ui/button'
import { ProfileForm } from '@/components/planner/profile-form'
import { CategorySettings } from './category-settings'
import { SpotifySettings } from '@/components/spotify/spotify-settings'

function GlassOpacity() {
  const { preferences, updatePreferences } = usePlanner()
  const saved = preferences.glassOpacity ?? 75
  const [opacity, setOpacity] = useState(saved)
  const [failed, setFailed] = useState(false)
  const slider = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const input = slider.current!
    const style = document.documentElement.style
    // Native change fires on release, so dragging only updates the preview.
    const commit = async () => {
      const value = input.valueAsNumber
      setFailed(false)
      try {
        await updatePreferences({glassOpacity: value})
      } catch {
        setFailed(true)
        setOpacity(saved)
        style.removeProperty('--glass-preview')
      }
    }
    input.addEventListener('change', commit)
    return () => {
      input.removeEventListener('change', commit)
      style.removeProperty('--glass-preview')
    }
  }, [saved, updatePreferences])

  return <div className="mt-4 rounded-xl border bg-card/60 p-3">
    <div className="flex items-center justify-between text-sm font-semibold">
      <label htmlFor="glass-opacity">Glass opacity</label>
      <output htmlFor="glass-opacity" className="tabular-nums">{opacity}%</output>
    </div>
    <input ref={slider} id="glass-opacity" type="range" min={0} max={100} step={1}
      value={opacity} aria-valuetext={opacity+'%'} className="block h-9 w-full cursor-pointer accent-primary"
      onChange={event => {
        const value = event.currentTarget.valueAsNumber
        setOpacity(value)
        document.documentElement.style.setProperty('--glass-preview', value+'%')
      }} />
    <div className="flex justify-between text-xs text-muted-foreground"><span>Transparent</span><span>Opaque</span></div>
    {failed && <p role="alert">Could not save opacity. Please try again.</p>}
  </div>
}

export function SettingsPanel() {
  const [saving, setSaving] = useState(false)
  const [failed, setFailed] = useState(false)
  const { preferences, updatePreferences, resetDemo, clearAll } = usePlanner()
  const {game,setEnabled}=useGame()
  const { keepCopy } = useBackup()
  const afterCopy = async (question: string, action: () => void) => {
    if (!window.confirm(question)) return
    try { await keepCopy() } catch (e) { console.warn('Could not keep a copy', e) }
    action()
  }

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
      <PlannerCard title="App style" icon={Brush} className="lg:col-span-2">
        <div role="group" aria-label="App style" className="grid gap-3 sm:grid-cols-2">
          {(['cozy','minimal'] as const).map(style => {
            const active = (preferences.appStyle ?? 'cozy') === style
            return <button type="button" key={style} className="style-option" disabled={saving}
              aria-pressed={active} onClick={async () => {
                if (active) return
                setSaving(true)
                setFailed(false)
                try { await updatePreferences({ appStyle: style }) }
                catch { setFailed(true) }
                finally { setSaving(false) }
              }}>
              <span aria-hidden="true" className={'style-sample sample-'+style}><i/><i/><i/></span>
              <span className="block p-3">
                <strong>{style === 'cozy' ? 'Cozy' : 'Minimal'}</strong>
                <span className="block text-sm text-muted-foreground">{style === 'cozy'
                  ? 'Illustrated landscapes, paper textures and a companion.'
                  : 'Clean panels, compact spacing and subtle color accents.'}</span>
              </span>
            </button>
          })}
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t pt-4">
          <div>
            <h3 className="font-semibold">Panel finish</h3>
            <p className="text-sm text-muted-foreground">Choose opaque cards or frosted glass.</p>
          </div>
          <div role="group" aria-label="Panel finish" className="appearance">
            {(['solid','glass'] as const).map(surface =>
              <button key={surface} type="button" disabled={saving}
                aria-pressed={(preferences.surface ?? 'solid') === surface}
                onClick={async () => {
                  setSaving(true)
                  setFailed(false)
                  try { await updatePreferences({ surface }) }
                  catch { setFailed(true) }
                  finally { setSaving(false) }
                }}>
                <span className={'finish-icon '+surface} aria-hidden="true"/>
                {surface === 'glass' ? 'Glass' : 'Solid'}
              </button>)}
          </div>
        </div>
        {preferences.surface === 'glass' && <GlassOpacity />}
      </PlannerCard>
      <PlannerCard title="Theme" icon={Palette} className="lg:col-span-2">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div><h3 className="font-semibold">Appearance</h3>
          <p className="text-sm text-muted-foreground">Auto follows your local time and switches to dark at 6 PM.</p></div>
          <Appearance />
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-3">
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
        {failed && <p role="alert">Could not save your design. Please try again.</p>}
      </PlannerCard>
      <div className="grid min-w-0 content-start gap-5">
      <PlannerCard title="Profile" icon={UserRound}><ProfileForm /></PlannerCard>
      <BackupSettings />
      </div>

      <div className="grid min-w-0 content-start gap-5">
      <CategorySettings />
      <NotificationSettings />

      <PlannerCard title="Cozy game" icon={Sprout} description="Earn rewards for completing tasks.">
        <label className="flex items-center gap-3 text-sm font-bold text-foreground">
          <input type="checkbox" checked={game.enabled} onChange={(e)=>setEnabled(e.target.checked)} className="size-5 accent-primary" />
          Enable productivity rewards
        </label>
        <p className="mt-2 text-xs text-muted-foreground">Turning this off pauses task rewards without deleting your room or earned furniture.</p>
      </PlannerCard>

      <SpotifySettings />
      <GmailSettings />
      </div>

      <PlannerCard
        title="Data"
        icon={Database}
        description="Your planner is saved on this device."
      >
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" className="rounded-xl font-bold" onClick={() => afterCopy('Replace all your events and tasks with the sample data?', resetDemo)}>
            Restore sample data
          </Button>
          <Button
            variant="destructive"
            className="rounded-xl font-bold"
            onClick={() => afterCopy('Remove all events and tasks? This cannot be undone.', clearAll)}
          >
            Clear all events &amp; tasks
          </Button>
        </div>
      </PlannerCard>

      <PlannerCard title="Administration" icon={Shield} description="Password required.">
        <a className="font-semibold text-primary underline underline-offset-4" href="/admin/">Open admin panel</a>
      </PlannerCard>
    </div>
  )
}
