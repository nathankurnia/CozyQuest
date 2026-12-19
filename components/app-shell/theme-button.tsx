'use client'

import { Palette } from 'lucide-react'
import { useState } from 'react'
import { usePlanner } from '@/components/planner/planner-provider'

export const themes = [
  ['forest', 'Forest Camp', '/images/forest-banner.png'],
  ['coast', 'Lavender Coast', '/images/lavender-coast.webp'],
  ['orchard', 'Autumn Orchard', '/images/autumn-orchard.webp'],
] as const

export function ThemeButton() {
  const { preferences, updatePreferences } = usePlanner()
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const index = themes.findIndex(([id]) => id === (preferences.theme ?? 'forest'))
  const [theme, name] = themes[(index + 1) % themes.length]
  return <div>
    <button type="button" disabled={busy} title={'Switch to ' + name} aria-label={'Switch to ' + name}
      className="flex items-center gap-2 rounded-xl border border-white/30 bg-black/15 px-3 py-2 text-sm font-bold text-sidebar-foreground hover:bg-white/15"
      onClick={async () => {
        setBusy(true)
        setFailed(false)
        try { await updatePreferences({ theme }) }
        catch { setFailed(true) }
        finally { setBusy(false) }
      }}>
      <Palette size={18} /> Theme
    </button>
    {failed && <span role="alert" className="text-xs text-white">Could not save theme.</span>}
  </div>
}
