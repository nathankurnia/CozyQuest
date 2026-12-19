import { formatDate, timeToMinutes } from '@/lib/planner/date'
import { getCategory, TONE_STYLES } from '@/lib/planner/categories'
import type { PlannerEvent } from '@/lib/planner/types'

export function WeekGrid({ days, events, today, openDay }: { days:string[]; events:PlannerEvent[]; today:string; openDay:(day:string)=>void }) {
  return <div className="week-grid-scroll" tabIndex={0} role="region" aria-label="Weekly timetable">
    <div className="week-grid-head"><span>Time</span>{days.map(day=><button key={day} data-today={day===today} onClick={()=>openDay(day)}>
      {formatDate(day,{weekday:'short'})}<b>{formatDate(day,{day:'numeric'})}</b></button>)}</div>
    <div className="week-grid-body">
      <div className="week-times">{Array.from({length:24},(_,h)=><span key={h}>{String(h).padStart(2,'0')}:00</span>)}</div>
      {days.map(day=>{
        const items=events.filter(e=>e.date===day)
        const ends:number[]=[]
        return <div className="week-column" key={day}>{items.map(e=>{
          const start=timeToMinutes(e.start),end=timeToMinutes(e.end)
          if(!Number.isFinite(start)||!(end>start))return null
          let lane=ends.findIndex(t=>t<=start)
          if(lane<0)lane=ends.length
          ends[lane]=end
          const peers=items.filter(other=>timeToMinutes(other.start)<end && timeToMinutes(other.end)>start).length
          const width=100/Math.max(lane+1,peers)
          return <button key={e.id} className={'week-booking '+TONE_STYLES[getCategory(e.categoryId).tone].soft}
            title={e.start+'–'+e.end+' '+e.title} aria-label={e.start+'–'+e.end+' '+e.title}
            style={{top:start/1440*100+'%',height:(end-start)/1440*100+'%',left:lane*width+'%',width:width+'%'}}
            onClick={()=>openDay(day)}>{e.title}</button>
        })}</div>
      })}
    </div>
  </div>
}
