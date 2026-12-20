'use client'

import { useState } from 'react'
import { Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { formatDate } from '@/lib/planner/date'
import { describeRepeat } from '@/lib/planner/repeat'
import type { PlannerEvent } from '@/lib/planner/types'
import { usePlanner } from './planner-provider'

/** Deletes an event. For a repeating one it first asks which dates to delete. */
export function DeleteEventButton({ event }: { event: PlannerEvent }) {
  const { deleteEvent } = usePlanner()
  const [asking, setAsking] = useState(false)

  return (
    <>
      <Button
        variant="ghost"
        size="icon-sm"
        className="rounded-lg text-muted-foreground hover:text-destructive"
        onClick={() => (event.repeat ? setAsking(true) : deleteEvent(event))}
        aria-label={`Delete event: ${event.title}`}
      >
        <Trash2 aria-hidden="true" />
      </Button>
      {event.repeat && (
        <Dialog open={asking} onOpenChange={setAsking}>
          <DialogContent className="rounded-3xl bg-card p-6 sm:max-w-sm">
            <DialogHeader>
              <DialogTitle className="text-xl font-extrabold">Delete “{event.title}”?</DialogTitle>
              <DialogDescription>{describeRepeat(event.repeat)}.</DialogDescription>
            </DialogHeader>
            <div className="grid gap-2">
              <Button variant="outline" size="lg" onClick={() => deleteEvent(event, 'one')}>
                Only {formatDate(event.date, { month: 'long', day: 'numeric', year: 'numeric' })}
              </Button>
              <Button variant="outline" size="lg" onClick={() => deleteEvent(event, 'later')}>This and all later dates</Button>
              <Button variant="destructive" size="lg" onClick={() => deleteEvent(event, 'all')}>Every date, including past ones</Button>
              <Button variant="ghost" size="lg" onClick={() => setAsking(false)}>Cancel</Button>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </>
  )
}
