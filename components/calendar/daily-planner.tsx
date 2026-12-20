'use client'

import { useState } from 'react'
import { Sun, CloudSun, CloudDrizzle, CloudRain, Snowflake, Wind, CloudLightning, Check } from 'lucide-react'
import { usePlanner } from '@/components/planner/planner-provider'
import { AddTaskButton } from '@/components/planner/task-form-dialog'
import { EventFormDialog } from '@/components/planner/event-form-dialog'
import { DailySong } from '@/components/spotify/daily-song'
import { formatDate, getWeekDays, timeToMinutes } from '@/lib/planner/date'
import type { PlannerEvent } from '@/lib/planner/types'
import './daily-planner.css'

const conditions = [
  {label:'Sunny',Icon:Sun},{label:'Partly cloudy',Icon:CloudSun},{label:'Drizzle',Icon:CloudDrizzle},
  {label:'Rain',Icon:CloudRain},{label:'Snow',Icon:Snowflake},{label:'Windy',Icon:Wind},{label:'Storm',Icon:CloudLightning}
]
const hours = Array.from({length:24},(_,hour)=>hour)
const clock = (hour:number)=>String(hour).padStart(2,'0')+':00'

export function DailyPlanner() {
  const { selectedDate, setSelectedDate, events, tasks, toggleTask, preferences, updateDay } = usePlanner()
  const entry = preferences.days?.[selectedDate] ?? {}
  const checked = entry.checked ?? []
  const onDay = events.filter(e=>e.date===selectedDate)
  const allDay = onDay.filter(e=>e.allDay)
  const dayEvents = onDay.filter(e=>!e.allDay)
  const dayTasks = tasks.filter(t=>t.dueDate===selectedDate)
  const [all,setAll] = useState(false)
  const [editing,setEditing] = useState<PlannerEvent>()
  const starts = (e:PlannerEvent)=>timeToMinutes(e.start)
  const ends = (e:PlannerEvent)=>timeToMinutes(e.end)
  const row = (label:string, items:PlannerEvent[]) => <tr key={label}><th scope="row">{label}</th><td>{items.map(e=><label key={e.id}><input type="checkbox" aria-label={'Mark '+e.title+' complete'} checked={checked.includes(e.id)} onChange={()=>updateDay(selectedDate,{checked:checked.includes(e.id)?checked.filter(id=>id!==e.id):[...checked,e.id]})}/></label>)}</td>
    <td>{items.map(e=><button key={e.id} title={(e.allDay?'All day':e.start+'–'+e.end)+' '+e.title} data-done={checked.includes(e.id)} onClick={()=>setEditing(e)}>{e.title}</button>)}</td></tr>
  return <article className="daily-page">
    <header className="daily-top"><div className="daily-date">
      <label>Date <input aria-label="Planner date" type="date" value={selectedDate} onChange={e=>{if(e.target.value)setSelectedDate(e.target.value)}}/></label>
      <div className="daily-week">{getWeekDays(selectedDate).map(d=><button key={d} aria-label={formatDate(d,{weekday:'long',month:'long',day:'numeric'})} aria-pressed={d===selectedDate} onClick={()=>setSelectedDate(d)}>{formatDate(d,{weekday:'short'})}</button>)}</div>
      <div className="daily-weather" aria-label="Weather">{conditions.map(({label,Icon})=><button key={label} title={label} aria-label={label} aria-pressed={entry.weather===label} onClick={()=>updateDay(selectedDate,{weather:entry.weather===label?'':label})}><Icon size={23}/></button>)}</div>
    </div></header>
    <div className="daily-columns"><section><table className="daily-agenda"><thead><tr><th>Time</th><th aria-label="Completed"><Check size={17}/></th><th>Activity</th></tr></thead>
      <tbody>{allDay.length>0 && row('All day',allDay)}{hours.map(h=>{
        const hits=dayEvents.filter(e=>starts(e)<(h+1)*60 && ends(e)>h*60)
        if (!all && (h<4 || h>22) && !hits.length) return null
        return row(clock(h),hits)
      })}</tbody></table>
      <button className="daily-hours" aria-pressed={all} onClick={()=>setAll(!all)}>{all?'Show daytime hours':'Show all 24 hours'}</button>
    </section><aside>
      <section><h3>Today’s goals</h3><div className="daily-goals">{[0,1,2,3].map(i=><label key={i}><i/><input aria-label={'Goal '+(i+1)} defaultValue={entry.goals?.[i]??''} maxLength={160} onBlur={e=>{
        const goals=[...(entry.goals??[])];goals[i]=e.target.value
        if(e.target.value!==(entry.goals?.[i]??'')) updateDay(selectedDate,{goals})
      }}/></label>)}</div></section>
      <section><h3>To-do list</h3><div className="daily-tasks">{dayTasks.map(t=><label key={t.id}><input type="checkbox" checked={t.completed} onChange={()=>toggleTask(t.id)}/><span>{t.title}</span></label>)}
      <AddTaskButton defaultDate={selectedDate} variant="outline" label="Add task" /></div></section>
      <section><h3>Song of the day</h3><DailySong date={selectedDate} /></section>
      <section className="daily-notes"><h3>Notes</h3><textarea aria-label="Daily notes" defaultValue={entry.notes??''} onBlur={e=>{if(e.target.value!==(entry.notes??''))updateDay(selectedDate,{notes:e.target.value})}}/></section>
    </aside></div>
    <EventFormDialog open={!!editing} onOpenChange={open=>{if(!open)setEditing(undefined)}} event={editing}/>
  </article>
}
