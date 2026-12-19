'use client'

import { useState, type FormEvent, type ReactNode } from 'react'
import { Capacitor, registerPlugin } from '@capacitor/core'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

interface AdminVerifier { verify(options: { password: string }): Promise<{ valid: boolean }> }
const ios = registerPlugin<AdminVerifier>('AdminAccess')
declare global { interface Window { cozyAdmin?: AdminVerifier } }

export function AdminGate({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  if (process.env.NEXT_PUBLIC_NATIVE_BUILD !== '1') return children
  async function unlock(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const password = String(new FormData(form).get('password') ?? '')
    setBusy(true)
    try {
      const verifier = window.cozyAdmin ?? (Capacitor.getPlatform() === 'ios' ? ios : undefined)
      if (!verifier) throw Error('Verifier unavailable')
      const { valid } = await verifier.verify({ password })
      form.reset()
      setOpen(valid)
      setMessage(valid ? '' : 'Incorrect admin password.')
    } catch { setMessage('Admin access is unavailable. Please reopen the app and try again.') }
    finally { setBusy(false) }
  }
  if (open) return <><div className="mb-3 flex justify-end"><Button variant="outline" onClick={()=>setOpen(false)}>Lock admin</Button></div>{children}</>
  return <form onSubmit={unlock} className="paper mx-auto max-w-md space-y-4 rounded-xl border p-6">
    <h1 className="font-display text-2xl font-bold">Admin sign in</h1>
    <label className="block font-semibold">Admin password<Input name="password" type="password" autoComplete="current-password" maxLength={1024} required /></label>
    <Button disabled={busy} type="submit">Unlock admin</Button>
    <p role="status">{message}</p>
  </form>
}
