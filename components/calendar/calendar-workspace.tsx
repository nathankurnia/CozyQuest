'use client'

import { useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { WeekGrid } from './week-grid'
import { DailyPlanner } from './daily-planner'
import { MonthCards } from './month-calendar'
import { usePlanner } from '@/components/planner/planner-provider'
import { Button } from '@/components/ui/button'
import { addDays, addMonths, formatDate, getWeekDays } from '@/lib/planner/date'
import { FIRST_YEAR, YEARS_AHEAD } from '@/lib/planner/repeat'

type View = 'day' | 'week' | 'month'

export function CalendarWorkspace() {
  const [view,setView] = useState<View>('month')
  const {today,selectedDate,setSelectedDate,events,isLoading} = usePlanner()
  const week=getWeekDays(selectedDate)
  const year=Number(selectedDate.slice(0,4))
  const lastYear=Number(today.slice(0,4))+YEARS_AHEAD
  const move=(step:number)=>setSelectedDate(view==='month' ? addMonths(selectedDate,step*12) : addDays(selectedDate,step*(view==='week'?7:1)))
  const shortDate=(d:string)=>formatDate(d,{month:'short',day:'numeric'})
  const heading=view==='week' ? shortDate(week[0])+' – '+shortDate(week[6]) : formatDate(selectedDate,view==='month'?{year:'numeric'}:{weekday:'long',month:'short',day:'numeric'})
  return <section className={'planner-sheet calendar-'+view}>
    <div className="calendar-tools">
      <div role="group" aria-label="Calendar view" className="flex rounded-xl bg-muted p-1">
        {(['day','week','month'] as const).map(v=><Button size="sm" key={v} variant={view===v?'default':'ghost'} aria-pressed={view===v} onClick={()=>setView(v)} className="capitalize">{v}</Button>)}
      </div>
      {view==='month' ? <div role="group" aria-label="Year" className="flex items-center">
        <Button size="icon-sm" variant="ghost" aria-label="Previous year" disabled={year<=FIRST_YEAR} onClick={()=>move(-1)}><ChevronLeft /></Button>
        <span aria-live="polite" className="min-w-12 text-center text-sm font-bold tabular-nums">{year}</span>
        <Button size="icon-sm" variant="ghost" aria-label="Next year" disabled={year>=lastYear} onClick={()=>move(1)}><ChevronRight /></Button>
        <Button size="sm" variant="ghost" onClick={()=>setSelectedDate(today)}>Today</Button>
      </div> : <div className="flex items-center">
        <Button size="icon-sm" variant="ghost" aria-label="Previous period" onClick={()=>move(-1)}><ChevronLeft /></Button>
        <Button size="sm" variant="ghost" onClick={()=>setSelectedDate(today)}>Today</Button>
        <Button size="icon-sm" variant="ghost" aria-label="Next period" onClick={()=>move(1)}><ChevronRight /></Button>
      </div>}
    </div>
    <header className="planner-banner">
      <div><small>{view==='day'?'Daily planner':view==='week'?'Weekly schedule':'Year at a glance'}</small>
      <h2>{heading}</h2></div>
      {view==='month' && <span><i/> Scheduled</span>}
    </header>
    {isLoading ? <p role="status">Loading schedule…</p> : view==='week' ?
      <WeekGrid days={week} events={events} today={today} openDay={day=>{setSelectedDate(day);setView('day')}} /> : view==='month' ? <MonthCards openDay={day=>{setSelectedDate(day);setView('day')}} /> : <DailyPlanner key={selectedDate}/>}
  </section>
}
