import { formatDate, timeToMinutes } from '@/lib/planner/date'
import { TONE_STYLES } from '@/lib/planner/categories'
import { usePlanner } from '@/components/planner/planner-provider'
import type { PlannerEvent } from '@/lib/planner/types'

export function WeekGrid({ days, events, today, openDay }: { days:string[]; events:PlannerEvent[]; today:string; openDay:(day:string)=>void }) {
  const {getCategory}=usePlanner()
  const allDay=events.filter(e=>e.allDay&&e.date>=days[0]&&e.date<=days[6])
  return <div className="week-grid-scroll" tabIndex={0} role="region" aria-label="Weekly timetable">
    <div className="week-grid-head"><span>Time</span>{days.map(day=><button key={day} data-today={day===today} onClick={()=>openDay(day)}>
      {formatDate(day,{weekday:'short'})}<b>{formatDate(day,{day:'numeric'})}</b></button>)}</div>
    {allDay.length>0 && <div className="week-all-day"><span>All day</span>{days.map(day=><div key={day}>{allDay.filter(e=>e.date===day).map(e=>
      <button key={e.id} className={TONE_STYLES[getCategory(e.categoryId).tone].soft} title={e.title} aria-label={'All day '+e.title} onClick={()=>openDay(day)}>{e.title}</button>)}</div>)}</div>}
    <div className="week-grid-body">
      <div className="week-times">{Array.from({length:24},(_,h)=><span key={h}>{String(h).padStart(2,'0')}:00</span>)}</div>
      {days.map(day=>{
        const items=events.filter(e=>e.date===day&&!e.allDay).sort((a,b)=>timeToMinutes(a.start)-timeToMinutes(b.start))
        const ends:number[]=[]
        let cluster={lanes:0}
        const blocks=items.flatMap(e=>{
          const start=timeToMinutes(e.start),end=timeToMinutes(e.end)
          if(!Number.isFinite(start)||!(end>start))return []
          if(ends.every(t=>t<=start)){ ends.length=0; cluster={lanes:0} }
          let lane=ends.findIndex(t=>t<=start)
          if(lane<0)lane=ends.length
          ends[lane]=end
          cluster.lanes=ends.length
          return [{e,start,end,lane,cluster}]
        })
        return <div className="week-column" data-today={day===today} key={day}>{blocks.map(({e,start,end,lane,cluster})=>{
          const width=100/cluster.lanes
          return <button key={e.id} className={'week-booking '+TONE_STYLES[getCategory(e.categoryId).tone].soft}
            title={e.start+'–'+e.end+' '+e.title} aria-label={e.start+'–'+e.end+' '+e.title}
            style={{top:start/1440*100+'%',height:(end-start)/1440*100+'%',left:lane*width+'%',width:width+'%'}}
            onClick={()=>openDay(day)}>{e.title}</button>
        })}</div>
      })}
    </div>
  </div>
}
