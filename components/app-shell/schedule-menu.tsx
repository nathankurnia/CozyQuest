'use client'
import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { CalendarDays, ChevronDown, List } from 'lucide-react'
import { usePathname } from 'next/navigation'

export function ScheduleMenu({ mobile = false }: { mobile?: boolean }) {
  const [open,setOpen] = useState(false)
  const container = useRef<HTMLLIElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const path = usePathname().replace(/\/$/,'')
  useEffect(()=>{
    if (!open) return
    const close = (event: PointerEvent) => {
      if (!container.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown',close)
    return ()=>document.removeEventListener('pointerdown',close)
  },[open])
  return <li ref={container} className={'schedule-menu '+(mobile?'mobile-menu':'')}
    onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))setOpen(false)}}
    onKeyDown={e=>{if(e.key==='Escape'){setOpen(false);trigger.current?.focus()}}}>
    <button ref={trigger} aria-expanded={open} data-active={['/calendar','/activities'].includes(path)}
      onClick={()=>setOpen(!open)}><CalendarDays size={18}/>Schedule<ChevronDown size={13}/></button>
    {open && <div>{[{href:'/calendar',label:'Calendar',Icon:CalendarDays},{href:'/activities',label:'Activities',Icon:List}].map(({href,label,Icon})=>
      <Link key={href} href={href} aria-current={path===href?'page':undefined} onClick={()=>setOpen(false)}><Icon size={16}/>{label}</Link>)}</div>}
  </li>
}
