'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { ArrowRight, CalendarDays, CheckCheck, ChevronRight, ListChecks } from 'lucide-react'
import { usePlanner } from '@/components/planner/planner-provider'
import { formatDate, toISODate } from '@/lib/planner/date'
import { WelcomeDivider } from '@/components/planner/welcome-divider'
import { WelcomeBrand } from '@/components/planner/welcome-brand'
import { usePlannerEntrance } from '@/components/planner/use-planner-entrance'
import './home.css'

export default function HomePage() {
  const { preferences, events, tasks, setSelectedDate } = usePlanner()
  const enter = usePlannerEntrance()
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const refresh = () => setNow(new Date())
    const timer = window.setInterval(refresh, 15000)
    window.addEventListener('focus', refresh)
    return () => {
      clearInterval(timer)
      window.removeEventListener('focus', refresh)
    }
  }, [])

  const date = toISODate(now)
  const time = now.toTimeString().slice(0,5)
  const remaining = events.filter(e => e.date === date && e.end > time)
    .sort((a,b) => a.start.localeCompare(b.start))
  const next = remaining.find(e => !e.allDay) ?? remaining[0]
  const due = tasks.filter(task => task.dueDate === date)
  const done = due.filter(task => task.completed).length
  const birthday = preferences.birthday?.slice(5) === date.slice(5)
  const greeting = birthday ? 'Happy birthday' : now.getHours() < 12 ? 'Good morning' : now.getHours() < 18 ? 'Good afternoon' : 'Good evening'
  const open = (destination: '/dashboard' | '/calendar' | '/tasks') =>
    (event: { preventDefault(): void }) => {
      event.preventDefault()
      setSelectedDate(date)
      void enter(undefined, destination)
    }

  return <main className="welcome-page">
    <div className="welcome-card home-screen">
      <WelcomeDivider />
      <aside className="welcome-view">
        <WelcomeBrand />
        <div className="welcome-copy">
          <h1>{greeting}{preferences.name ? ', ' + preferences.name : ''}!</h1>
          <p>Take a moment to see what’s on your schedule.</p>
        </div>
      </aside>
      <section className="home-panel" aria-label="Today">
        <header>
          <div>
            <p className="home-caption">{formatDate(date,{weekday:'long',month:'long',day:'numeric'})}</p>
            <h2>Your day ahead</h2>
          </div>
        </header>
        <Link className="home-item" href="/calendar" onNavigate={open('/calendar')}>
          <CalendarDays/>
          <div>
            <span>{next ? (next.allDay ? 'Today' : next.start <= time ? 'Happening now' : 'Up next') : 'Calendar'}</span>
            <strong>{next?.title ?? 'Your schedule is clear'}</strong>
            <small>{next ? (next.allDay ? 'All day' : next.start+' – '+next.end)+(next.location?' · '+next.location:'') : 'No more events scheduled for today.'}</small>
          </div><ChevronRight size={18}/>
        </Link>
        <Link className="home-item" href="/tasks" onNavigate={open('/tasks')}>
          {done === due.length && done > 0 ? <CheckCheck/> : <ListChecks/>}
          <div>
            <span>Tasks due today</span>
            <strong>{!due.length ? 'No tasks due' : done === due.length ? 'All done for today' : (due.length-done)+' remaining'}</strong>
            {due.length > 0 && <progress aria-label="Tasks completed today" value={done} max={due.length}/>}
          </div><ChevronRight size={18}/>
        </Link>
        <Link className="home-open" href="/dashboard" onNavigate={open('/dashboard')}>Open dashboard <ArrowRight size={19}/></Link>
      </section>
    </div>
  </main>
}
