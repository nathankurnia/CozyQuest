'use client'

import { useState } from 'react'
import { Pencil } from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { PlannerEvent } from '@/lib/planner/types'
import { EventFormDialog } from './event-form-dialog'

export function EditEventButton({ event }: { event: PlannerEvent }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button variant="ghost" size="icon-sm" className="rounded-lg text-muted-foreground" onClick={() => setOpen(true)} aria-label={`Edit event: ${event.title}`}>
        <Pencil aria-hidden="true" />
      </Button>
      <EventFormDialog open={open} onOpenChange={setOpen} event={event} />
    </>
  )
}
