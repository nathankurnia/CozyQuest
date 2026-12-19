'use client'

import { useState, type FormEvent, type ReactNode } from 'react'
import { usePlanner } from './planner-provider'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import type { Preferences } from '@/lib/planner/types'

export function ProfileForm({ first = false }: { first?: boolean }) {
  const { preferences, today, updatePreferences } = usePlanner()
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
      await updatePreferences({ name: field('name'), birthday: field('birthday'), role,
        occupation: field('occupation'), university: studying ? field('university') : '',
        bio: field('bio'), profileComplete: true })
      setStatus('Profile saved.')
    } catch { setStatus('Your profile could not be saved. Please try again.') }
    finally { setBusy(false) }
  }

  return <form onSubmit={submit} className="space-y-4">
    <fieldset disabled={busy} className="grid gap-4 sm:grid-cols-2">
      <label className="grid gap-1 text-sm font-semibold">Your name
        <Input name="name" autoComplete="given-name" required maxLength={40} defaultValue={preferences.name} /></label>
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
    <Button disabled={busy} type="submit">{busy ? 'Saving…' : first ? 'Open my planner' : 'Save profile'}</Button>
    <p role="status" className="text-sm">{status}</p>
  </form>
}

export function ProfileGate({ children }: { children: ReactNode }) {
  const { preferences, isLoading, error } = usePlanner()
  if (error) return <main className="p-6" role="alert">Your local planner could not be loaded. Please reopen the app to try again.</main>
  if (isLoading) return <main className="p-6" role="status">Opening your planner…</main>
  if (preferences.profileComplete) return children
  return <main className="grid min-h-dvh place-items-center p-4"><section className="paper w-full max-w-xl rounded-2xl border bg-card p-6 shadow-sm">
    <h1 className="font-display text-3xl font-bold">Welcome to CozyQuest</h1>
    <p className="mb-6 mt-2 text-muted-foreground">What should we call you? Only your name is required. You can edit your profile in Settings.</p>
    <ProfileForm first />
  </section></main>
}
