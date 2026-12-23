'use client'

import { useEffect } from 'react'
import { Minimize2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { DEFAULT_LONG_BREAK, type FocusSession } from '@/lib/planner/focus'
import { FocusControls, phaseLabel, useCountdown } from './focus-card'
import { useFocus } from './focus-provider'

/** Only the timer, over everything else. */
export function FocusScreen() {
  const { session, screen, setScreen, error } = useFocus()

  useEffect(() => {
    if (!screen) return
    // iPhones have no full screen for pages; there it simply covers the app.
    document.documentElement.requestFullscreen?.().catch(() => {})
    const left = () => { if (!document.fullscreenElement) setScreen(false) }
    document.addEventListener('fullscreenchange', left)
    return () => {
      document.removeEventListener('fullscreenchange', left)
      if (document.fullscreenElement) void document.exitFullscreen().catch(() => {})
    }
  }, [screen, setScreen])

  return (
    <Dialog open={screen} onOpenChange={setScreen}>
      <DialogContent showCloseButton={false}
        className="inset-0 top-0 left-0 flex h-dvh max-w-none translate-x-0 translate-y-0 flex-col items-center justify-center gap-8 rounded-none bg-background p-6 text-foreground ring-0 sm:max-w-none">
        {session && <Session session={session} />}
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <Button variant="ghost" className="absolute top-4 right-4" onClick={() => setScreen(false)}><Minimize2 aria-hidden="true" /> Exit full screen</Button>
      </DialogContent>
    </Dialog>
  )
}

const RADIUS = 46
const LENGTH = 2 * Math.PI * RADIUS

function Session({ session }: { session: FocusSession }) {
  const { left, text } = useCountdown(session)
  const minutes = session.phase === 'focus' ? session.workMinutes : session.long ? session.longBreakMinutes ?? DEFAULT_LONG_BREAK : session.breakMinutes
  const share = Math.min(1, left / (minutes * 60_000))
  return (
    <>
      <DialogTitle className="max-w-2xl text-center font-display text-2xl leading-snug font-semibold break-words">{session.label}</DialogTitle>
      <div className="relative size-[min(70vw,48vh)]">
        <svg viewBox="0 0 100 100" className="size-full -rotate-90" aria-hidden="true">
          <circle cx="50" cy="50" r={RADIUS} fill="none" strokeWidth="3" className="stroke-muted" />
          <circle cx="50" cy="50" r={RADIUS} fill="none" strokeWidth="3" strokeLinecap="round" className="stroke-primary"
            strokeDasharray={LENGTH} strokeDashoffset={LENGTH * (1 - share)} />
        </svg>
        <div className="absolute inset-0 grid place-content-center gap-2 text-center">
          <p role="timer" className="font-display text-[clamp(3rem,11vh,7rem)] leading-none font-semibold tabular-nums">{text}</p>
          <DialogDescription role="status" className="text-base font-semibold">{phaseLabel(session)}</DialogDescription>
        </div>
      </div>
      <div className="flex gap-2"><FocusControls session={session} /></div>
    </>
  )
}
