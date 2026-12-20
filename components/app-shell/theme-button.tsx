'use client'

import { Palette, Sun, Moon, Clock3 } from 'lucide-react'
import { useState } from 'react'
import { usePlanner } from '@/components/planner/planner-provider'

export const themes = [
  ['forest', 'Forest Camp', '/images/forest-banner.png'],
  ['coast', 'Lavender Coast', '/images/lavender-coast.webp'],
  ['orchard', 'Autumn Orchard', '/images/autumn-orchard.webp'],
  ['sakura', 'Sakura Garden', '/images/periods/sakura-day.webp'],
  ['dunes', 'Moonlit Dunes', '/images/periods/dunes-day.webp'],
  ['winter', 'Winter Haven', '/images/periods/winter-day.webp'],
] as const

export function ThemeButton() {
  const { preferences, updatePreferences } = usePlanner()
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const index = themes.findIndex(([id]) => id === (preferences.theme ?? 'forest'))
  const [theme, name] = themes[(index + 1) % themes.length]
  return <div className="theme-actions">
    <button type="button" disabled={busy} title={'Switch to ' + name} aria-label={'Switch to ' + name}
      className="flex items-center gap-2 rounded-xl border border-white/30 bg-black/15 px-3 py-2 text-sm font-bold text-sidebar-foreground hover:bg-white/15"
      onClick={async () => {
        setBusy(true)
        setFailed(false)
        try { await updatePreferences({ theme }) }
        catch { setFailed(true) }
        finally { setBusy(false) }
      }}>
      <Palette size={18} /> <span>Theme</span>
    </button>
    <Appearance />
    {failed && <span role="alert" className="text-xs text-white">Could not save theme.</span>}
  </div>
}

const modes = [
  ['auto', 'Auto', Clock3],
  ['light', 'Light', Sun],
  ['dark', 'Dark', Moon],
] as const

export function Appearance() {
  const { preferences, updatePreferences } = usePlanner()
  const [saving, setSaving] = useState(false)
  const [failed, setFailed] = useState(false)
  return <div>
    <div role="group" aria-label="Appearance" className="appearance">
      {modes.map(([appearance, label, Icon]) =>
        <button key={appearance} type="button" disabled={saving} title={label}
          aria-label={label} aria-pressed={(preferences.appearance ?? 'auto') === appearance}
          onClick={async () => {
            setSaving(true)
            setFailed(false)
            try { await updatePreferences({ appearance }) }
            catch { setFailed(true) }
            finally { setSaving(false) }
          }}>
          <Icon size={16} /><span>{label}</span>
        </button>
      )}
    </div>
    {failed && <p role="alert">Could not save appearance.</p>}
  </div>
}
