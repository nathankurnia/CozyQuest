'use client'

import { Leaf, Moon, Sun } from 'lucide-react'
import { useState } from 'react'
import { usePlanner } from './planner-provider'

export function WelcomeBrand() {
  const { updatePreferences } = usePlanner()
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)

  async function toggleMode() {
    const dark = document.documentElement.dataset.period === 'night'
    setBusy(true)
    setFailed(false)
    try {
      await updatePreferences({ appearance: dark ? 'light' : 'dark' })
    } catch {
      setFailed(true)
    } finally {
      setBusy(false)
    }
  }

  return <div>
    <div className="welcome-toolbar">
      <div className="welcome-brand"><Leaf size={22}/> CozyQuest</div>
      <button className="welcome-mode" type="button" disabled={busy} onClick={toggleMode}>
        <span className="to-dark"><Moon size={16}/> Dark<span className="sr-only"> mode</span></span>
        <span className="to-light"><Sun size={16}/> Light<span className="sr-only"> mode</span></span>
      </button>
    </div>
    {failed && <p role="alert">Could not save your display mode. Please try again.</p>}
  </div>
}
