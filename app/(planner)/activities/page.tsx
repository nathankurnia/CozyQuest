'use client'

import { useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { PageHeader } from '@/components/planner/page-header'
import { AddEventButton } from '@/components/planner/event-form-dialog'
import { EventTimeline } from '@/components/planner/event-timeline'
import { usePlanner } from '@/components/planner/planner-provider'
import { addDays, formatDate, getWeekDays } from '@/lib/planner/date'
import { nextRepeatOnly } from '@/lib/planner/repeat'
import type { PlannerEvent } from '@/lib/planner/types'

export default function ActivitiesPage() {
  const { events, today, isLoading, selectedDate, setSelectedDate } = usePlanner()
  const [filter,setFilter] = useState<string | null>(null)
  const week = getWeekDays(selectedDate)
  const move = (step:number) => {setSelectedDate(addDays(selectedDate,step*7));setFilter(null)}
  const groups = new Map<string, PlannerEvent[]>()
  // Unfiltered, a repeating event shows its past dates and only the next one.
  for (const event of filter ? events.filter(e=>e.date===filter) : nextRepeatOnly(events, today)) {
    const group = groups.get(event.date)
    if (group) group.push(event)
    else groups.set(event.date, [event])
  }

  return <>
    <PageHeader title="Activities" action={<AddEventButton defaultDate={today} />} />
    <section className="activity-book">
      <div className="flex items-center justify-between gap-2"><h2 className="flex-1 font-display text-lg font-semibold">{formatDate(week[0],{month:'short',day:'numeric'})} – {formatDate(week[6],{month:'short',day:'numeric'})}</h2>
      <Button size="icon-sm" variant="outline" aria-label="Previous week" onClick={()=>move(-1)}><ChevronLeft/></Button>
      <Button size="icon-sm" variant="outline" aria-label="Next week" onClick={()=>move(1)}><ChevronRight/></Button></div>
      <div className="week-sheet">{week.map(day=>{
        const items=events.filter(e=>e.date===day)
        return <button key={day} className="week-note" data-today={day===today} aria-pressed={filter===day} onClick={()=>{setSelectedDate(day);setFilter(day)}}
          aria-label={formatDate(day,{weekday:'long',month:'long',day:'numeric'})+', '+items.length+' events'}>
          <strong>{formatDate(day,{weekday:'short'})} <span>{formatDate(day,{day:'numeric'})}</span></strong>
          <span className="week-items">{items.slice(0,3).map(e=><span key={e.id}>{e.allDay ? '' : e.start+' · '}{e.title}</span>)}</span>
          <small>{items.length ? items.length+' '+(items.length===1?'event':'events') : 'Free'}</small>
        </button>
      })}</div>
    </section>
    {filter && <Button className="mb-3" variant="outline" onClick={()=>setFilter(null)}>Show all activities</Button>}
    {isLoading && <p role="status">Loading activities…</p>}
    {!isLoading && !groups.size && <p>No activities scheduled.</p>}
    <div className="space-y-5">{Array.from(groups, ([date, entries]) =>
      <section key={date} className="rounded-2xl border bg-card p-3 sm:p-5">
        <h2 className="activity-date-heading mb-3 font-display text-lg font-semibold">{formatDate(date, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}</h2>
        <EventTimeline events={entries} isToday={date === today} />
      </section>)}</div>
  </>
}
