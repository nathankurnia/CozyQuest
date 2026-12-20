'use client'

import { TONE_STYLES } from '@/lib/planner/categories'
import { formatDate, getMonthGrid, isSameMonth, timeToMinutes } from '@/lib/planner/date'
import { usePlanner } from '@/components/planner/planner-provider'
import type { PlannerEvent } from '@/lib/planner/types'

const hours = Array.from({length: 24}, (_, index) => index)
const clock = (hour: number) => String(hour).padStart(2, '0') + ':00'

function HourCell({hour, events}: {hour: number; events: PlannerEvent[]}) {
  const { getCategory } = usePlanner()
  const start = hour * 60
  const active = events.filter(e => timeToMinutes(e.start) < start + 60 && timeToMinutes(e.end) > start)
  const description = active.map(e => e.start + '–' + e.end + ' ' + e.title).join(', ') || 'Free'
  return <td title={clock(hour) + ' · ' + description}>
    <span className="sr-only">{description}</span>
    {active.map(event => {
      const from = Math.max(start, timeToMinutes(event.start))
      const to = Math.min(start + 60, timeToMinutes(event.end))
      return <span key={event.id} aria-hidden="true" className="hour-track">
        <span className={TONE_STYLES[getCategory(event.categoryId).tone].dot}
          style={{left: (from-start)/60*100+'%', width: (to-from)/60*100+'%'}} />
      </span>
    })}
  </td>
}

export function HourTable() {
  const {events, selectedDate} = usePlanner()
  const forDate = (date: string) => events.filter(e => e.date === date && !e.allDay)
  return <div className="hour-sheet">
    <div className="hour-key"><span><i />Free</span><span><i />Scheduled</span></div>
      <table className="hour-table day-hours"><caption className="sr-only">Daily availability in one-hour columns</caption>
        {['Night','Morning','Afternoon','Evening'].map((period,index)=>{
          const band=hours.slice(index*6,index*6+6)
          return <tbody key={period}><tr><th rowSpan={2} scope="rowgroup">{period}</th>{band.map(h=><th scope="col" key={h}>{clock(h)}</th>)}</tr>
            <tr>{band.map(h=><HourCell key={h} hour={h} events={forDate(selectedDate)}/>)}</tr></tbody>
        })}
      </table>
  </div>
}

export function MonthCards({openDay}: {openDay:(date:string)=>void}) {
  const {events,selectedDate,today}=usePlanner()
  const year=selectedDate.slice(0,4)
  const counts=new Map<string,number>()
  for(const e of events) counts.set(e.date,(counts.get(e.date)??0)+1)
  return <div className="month-card-grid">{Array.from({length:12},(_,index)=>{
    const month=year+'-'+String(index+1).padStart(2,'0')+'-01'
    const days=getMonthGrid(month)
    return <section key={month} className="month-tile" data-current={isSameMonth(today,month)}>
      <h3>{formatDate(month,{month:'long'})}<small>{month.slice(5,7)}</small></h3>
      <div className="month-dates">{['Mo','Tu','We','Th','Fr','Sa','Su'].map(d=><strong key={d}>{d}</strong>)}
      {days.map(date=>{
        if(!isSameMonth(date,month))return <span key={date}/>
        const count=counts.get(date)??0
        return <button type="button" key={date} onClick={()=>openDay(date)} data-busy={count>0} title={count+' scheduled'}
          aria-current={date===today?'date':undefined} aria-label={formatDate(date,{month:'long',day:'numeric',year:'numeric'})+', '+count+' events'}>
          {Number(date.slice(-2))}</button>
      })}</div>
    </section>
  })}</div>
}
