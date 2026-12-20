'use client'

import { RestoreBackup } from '@/components/backup/restore-backup'
import { ArrowRight, Check, ChevronDown, LockKeyhole } from 'lucide-react'
import { themes } from '@/components/app-shell/theme-button'
import { WelcomeDivider } from './welcome-divider'
import { WelcomeBrand } from './welcome-brand'
import { usePlannerEntrance } from './use-planner-entrance'
import './welcome.css'
import { useState, type FormEvent, type ReactNode } from 'react'
import { usePlanner } from './planner-provider'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import type { Preferences } from '@/lib/planner/types'

export function ProfileForm({ first = false }: { first?: boolean }) {
  const { preferences, today, updatePreferences } = usePlanner()
  const enter = usePlannerEntrance()
  const [name, setName] = useState(preferences.name ?? '')
  const [theme, setTheme] = useState<NonNullable<Preferences['theme']>>(preferences.theme ?? 'forest')
  const [style, setStyle] = useState<NonNullable<Preferences['appStyle']>>(preferences.appStyle ?? 'cozy')
  const [expanded, setExpanded] = useState(!first)
  const [role, setRole] = useState(preferences.role ?? '')
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState('')
  const studying = role === 'student' || role === 'working-student'

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const field = (name: string) => String(data.get(name) ?? '').trim()
    if (!field('name')) { setStatus('Please enter your name.'); return }
    setBusy(true)
    setStatus('')
    try {
      const save = () => updatePreferences({ name: field('name'), ...(first ? { theme, appStyle: style } : {}), birthday: field('birthday'), role,
        occupation: field('occupation'), university: studying ? field('university') : '',
        bio: field('bio'), profileComplete: true })
      if (first) await enter(save)
      else await save()
      setStatus('Profile saved.')
    } catch { setStatus('Your profile could not be saved. Please try again.') }
    finally { setBusy(false) }
  }

  async function skip() {
    setBusy(true)
    setStatus('')
    try { await enter(() => updatePreferences({ profileComplete: true })) }
    catch { setStatus('Setup could not be skipped. Please try again.') }
    finally { setBusy(false) }
  }

  const nameField = <label className="grid gap-1 text-sm font-semibold">{first ? 'What should we call you?' : 'Your name'}
    <Input name="name" autoComplete="given-name" required maxLength={40} placeholder="Your first name or nickname"
      value={name} onChange={event => setName(event.target.value)} /></label>

  return <form onSubmit={submit} className={first ? 'welcome-card' : 'space-y-4'}>
    {first && <WelcomeDivider />}
    {first && <aside className="welcome-view">
      <WelcomeBrand />
      <div className="welcome-copy">
        <h1>{name.trim() ? 'Hi, '+name.trim()+'!' : 'Welcome to CozyQuest'}</h1>
        <p>Make room for classes, work and the little things you look forward to.</p>
      </div>
    </aside>}
    <div className={first ? 'welcome-fields' : 'space-y-4'}>
    {first && <>
      <header><h2>Make it yours</h2><p>Start with a name. You can change everything later in Settings.</p></header>
      <fieldset disabled={busy} className="welcome-options">
        {nameField}
        <fieldset><legend>Choose your planner theme</legend>
          <div className="welcome-scenes">{themes.map(([id,title])=>
            <button type="button" key={id} aria-pressed={theme===id} onClick={()=>setTheme(id)}>
              <span data-scene={id}>{theme===id && <Check size={18}/>}</span>{title}
            </button>)}</div>
        </fieldset>
        <fieldset><legend>Planner style</legend>
          <div className="welcome-styles">{(['cozy','minimal'] as const).map(id=>
            <button key={id} type="button" aria-pressed={style===id} onClick={()=>setStyle(id)}>
              {id==='cozy'?'Cozy':'Minimal'}{style===id && <Check size={16}/>}
            </button>)}</div>
        </fieldset>
      </fieldset>
      <button type="button" className="welcome-more" aria-expanded={expanded} aria-controls="profile-details" onClick={()=>setExpanded(!expanded)}>
        More about you <small>Optional</small><ChevronDown size={16}/>
      </button>
    </>}
    <fieldset id="profile-details" hidden={!expanded} disabled={busy} onInvalid={()=>setExpanded(true)} className={expanded?'grid gap-4 sm:grid-cols-2':'hidden'}>
      {!first && nameField}
      <label className="grid gap-1 text-sm font-semibold">Birthday
        <Input type="date" name="birthday" autoComplete="bday" max={today} defaultValue={preferences.birthday} /></label>
      <label className="grid gap-1 text-sm font-semibold">Current activity
        <select className="rounded-md border bg-background p-2" value={role} onChange={e=>setRole(e.target.value as NonNullable<Preferences['role']>)}>
          <option value="">Select an activity</option><option value="student">Student</option>
          <option value="working">Working</option><option value="working-student">Studying and working</option>
          <option value="other">Other</option>
        </select></label>
      <label className="grid gap-1 text-sm font-semibold">Occupation
        <Input name="occupation" maxLength={100} autoComplete="organization-title" defaultValue={preferences.occupation} /></label>
      {studying && <label className="grid gap-1 text-sm font-semibold sm:col-span-2">University or school
        <Input name="university" maxLength={120} defaultValue={preferences.university} /></label>}
      <label className="grid gap-1 text-sm font-semibold sm:col-span-2">About you
        <textarea name="bio" rows={2} maxLength={500} className="rounded-md border bg-background p-2" defaultValue={preferences.bio} /></label>
    </fieldset>
    <div className="flex flex-wrap gap-2">
      <Button disabled={busy} type="submit">{busy ? 'Saving…' : first ? <>Open my planner <ArrowRight size={17}/></> : 'Save profile'}</Button>
      {first && <Button disabled={busy} type="button" variant="ghost" onClick={skip}>Skip for now</Button>}
      {first && <RestoreBackup variant="ghost" />}
    </div>
    {status && <p role="status" className="text-sm">{status}</p>}
    {first && <p className="welcome-private"><LockKeyhole size={13}/> Your profile stays on this device.</p>}
    </div>
  </form>
}

export function ProfileGate({ children }: { children: ReactNode }) {
  const { preferences, isLoading, error } = usePlanner()
  if (error) return <main className="p-6" role="alert">Your local planner could not be loaded. Please reopen the app to try again.</main>
  if (isLoading) return <main className="p-6" role="status">Opening your planner…</main>
  if (preferences.profileComplete) return children
  return <main className="welcome-page"><ProfileForm first /></main>
}
