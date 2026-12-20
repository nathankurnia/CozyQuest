'use client'

import { useEffect, useMemo, useState } from 'react'
import { CalendarClock, CheckSquare, Search as SearchIcon } from 'lucide-react'
import { CategoryChip } from '@/components/planner/category-chip'
import { EventFormDialog } from '@/components/planner/event-form-dialog'
import { usePlanner } from '@/components/planner/planner-provider'
import { TaskFormDialog } from '@/components/planner/task-form-dialog'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { formatDate } from '@/lib/planner/date'
import { eventTime } from '@/lib/planner/reminders'
import { searchPlanner, type SearchResult } from '@/lib/planner/search'
import { cn } from '@/lib/utils'

const OPEN_EVENT = 'cozyquest:search'

export function SearchButton({ compact = false }: { compact?: boolean }) {
  return (
    <button type="button" aria-label="Search" title="Search (Ctrl+K)" onClick={() => window.dispatchEvent(new Event(OPEN_EVENT))}
      className={cn('flex items-center gap-2 border border-white/30 bg-black/15 text-sm font-semibold text-sidebar-foreground outline-none hover:bg-white/15 focus-visible:ring-3 focus-visible:ring-sidebar-ring/70',
        compact ? 'size-9 shrink-0 justify-center rounded-full' : 'w-full rounded-xl px-3.5 py-2')}>
      <SearchIcon className="size-4" aria-hidden="true" />
      {!compact && <><span>Search</span><kbd className="ml-auto font-sans text-xs opacity-70">Ctrl K</kbd></>}
    </button>
  )
}

/** Finds events and tasks. Choosing one opens it for editing. */
export function Search() {
  const [open, setOpen] = useState(false)
  const [chosen, setChosen] = useState<SearchResult | null>(null)
  useEffect(() => {
    const show = () => setOpen(true)
    const shortcut = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== 'k' || !(event.ctrlKey || event.metaKey) || event.altKey || event.shiftKey) return
      event.preventDefault()
      if (!document.querySelector('[role=dialog]')) show()
    }
    window.addEventListener(OPEN_EVENT, show)
    window.addEventListener('keydown', shortcut)
    return () => {
      window.removeEventListener(OPEN_EVENT, show)
      window.removeEventListener('keydown', shortcut)
    }
  }, [])
  const close = (next: boolean) => { if (!next) setChosen(null) }

  return (
    <>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="top-[8dvh] flex max-h-[84dvh] translate-y-0 flex-col rounded-3xl bg-card p-5 sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-xl font-extrabold">Search</DialogTitle>
            <DialogDescription className="sr-only">Find events and tasks.</DialogDescription>
          </DialogHeader>
          {open && <Results onChoose={(result) => {
            setOpen(false)
            setChosen(result)
          }} />}
        </DialogContent>
      </Dialog>
      <EventFormDialog open={chosen?.kind === 'event'} onOpenChange={close} event={chosen?.kind === 'event' ? chosen.item : undefined} />
      <TaskFormDialog open={chosen?.kind === 'task'} onOpenChange={close} task={chosen?.kind === 'task' ? chosen.item : undefined} />
    </>
  )
}

function Results({ onChoose }: { onChoose: (result: SearchResult) => void }) {
  const { events, tasks, getCategory, today } = usePlanner()
  const [query, setQuery] = useState('')
  const results = useMemo(() => searchPlanner(query, events, tasks, (id) => getCategory(id).label, today), [query, events, tasks, getCategory, today])

  return (
    <>
      <Input type="search" autoFocus aria-label="Search events and tasks" placeholder="Title, place, note or category" value={query}
        onChange={(event) => setQuery(event.target.value)}
        onKeyDown={(event) => {
          if (event.key !== 'Enter' || !results[0]) return
          event.preventDefault()
          onChoose(results[0])
        }}
        className="h-11 shrink-0 rounded-xl bg-background" />
      <p role="status" className={cn('text-sm text-muted-foreground', results.length > 0 && 'sr-only')}>
        {!query.trim() ? 'Type to find an event or task.' : results.length ? `${results.length} found` : 'Nothing found.'}
      </p>
      {results.length > 0 && (
        <ul className="-mx-2 min-h-0 overflow-y-auto">
          {results.map((result) => {
            const { item, kind, date } = result
            const Icon = kind === 'event' ? CalendarClock : CheckSquare
            return (
              <li key={item.id}>
                <button type="button" onClick={() => onChoose(result)}
                  className="flex w-full items-center gap-3 rounded-xl px-2 py-2.5 text-left outline-none hover:bg-muted focus-visible:bg-muted">
                  <Icon className="size-5 shrink-0 text-primary" aria-label={kind === 'event' ? 'Event' : 'Task'} />
                  <span className="min-w-0 flex-1">
                    <span className={cn('block truncate font-bold', result.kind === 'task' && result.item.completed && 'line-through opacity-70')}>{item.title}</span>
                    <span className="block truncate text-xs text-muted-foreground">
                      {formatDate(date, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}
                      {result.kind === 'event' && ` · ${eventTime(result.item)}`}
                    </span>
                  </span>
                  <CategoryChip categoryId={item.categoryId} />
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </>
  )
}
