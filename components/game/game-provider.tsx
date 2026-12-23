'use client'
import {createContext,useContext,useCallback,useEffect,useState,type ReactNode} from 'react'
import {defaultGame,FURNITURE,TIERS,levelFromXp,canPlace,type GameData,type Appearance,type PlacedFurniture,type ThemeId} from '@/lib/game/types'
import {usePlanner} from '@/components/planner/planner-provider'
import {focusReward} from '@/lib/planner/focus'
import {readState,writeState} from '@/lib/device-storage'
const KEY='cozyquest-game-v1'
type GameContext = {
  game:GameData; ready:boolean; level:number;
  appearance:(patch:Partial<Appearance>)=>void; changeTheme:(theme:ThemeId)=>void;
  buy:(id:string)=>boolean; place:(item:PlacedFurniture)=>boolean; remove:(id:string)=>void;
  upgrade:()=>boolean; claimQuest:(id:string)=>boolean; setEnabled:(value:boolean)=>void
}
const Context=createContext<GameContext|null>(null)
function addTransaction(current:GameData,kind:'earn'|'spend',amount:number,label:string):GameData {
  return {...current,coins:current.coins+(kind==='earn'?amount:-amount),ledger:[{id:crypto.randomUUID(),kind,amount,label,date:new Date().toISOString()},...current.ledger].slice(0,100)}
}
export function GameProvider({children}:{children:ReactNode}) {
  const {tasks,isLoading,preferences:{focusLog}}=usePlanner()
  const [game,setGame]=useState<GameData>(defaultGame)
  const [ready,setReady]=useState(false)
  useEffect(()=>{
    let active=true
    readState(KEY).then(saved=>{
      if(!active)return
      if(saved){const parsed=JSON.parse(saved) as GameData;if(parsed.version!==1)throw Error('Unsupported game data');setGame(parsed)}
      setReady(true)
    }).catch(e=>console.error('Could not load game data',e))
    return ()=>{active=false}
  },[])
  useEffect(()=>{if(ready)void writeState(KEY,JSON.stringify(game)).catch(e=>console.error('Game save failed',e))},[game,ready])
  useEffect(()=>{
    if(!ready||isLoading||!game.enabled)return
    const newlyDone=tasks.filter(t=>t.completed&&!game.rewardedTaskIds.includes(t.id))
    if(!newlyDone.length)return
    setGame(current=>{
      let next=current
      for(const task of newlyDone){
        if(next.rewardedTaskIds.includes(task.id))continue
        const reward=task.priority==='high'?35:task.priority==='medium'?25:15
        next=addTransaction(next,'earn',reward,`Completed: ${task.title}`)
        next={...next,xp:next.xp+Math.round(reward/2),rewardedTaskIds:[...next.rewardedTaskIds,task.id]}
      }
      return next
    })
  },[tasks,ready,isLoading,game.rewardedTaskIds,game.enabled])
  useEffect(()=>{
    if(!ready||isLoading||!game.enabled||!focusLog)return
    const isNew=(g:GameData)=>focusLog.filter(e=>focusReward(e.minutes)>0&&!g.rewardedFocusIds?.includes(e.id))
    if(!isNew(game).length)return
    setGame(current=>{
      let next=current
      for(const entry of isNew(current)){
        const reward=focusReward(entry.minutes)
        next=addTransaction(next,'earn',reward,`Focused ${entry.minutes} min: ${entry.label}`)
        next={...next,xp:next.xp+Math.round(reward/2)}
      }
      return {...next,rewardedFocusIds:focusLog.filter(e=>focusReward(e.minutes)>0).map(e=>e.id)}
    })
  },[focusLog,ready,isLoading,game])
  const appearance=useCallback((patch:Partial<Appearance>)=>setGame(g=>({...g,appearance:{...g.appearance,...patch}})),[])
  const changeTheme=useCallback((theme:ThemeId)=>setGame(g=>({...g,theme})),[])
  const buy=useCallback((id:string)=>{
    const item=FURNITURE.find(f=>f.id===id)
    if(!item||game.coins<item.price||item.price===0)return false
    setGame(g=>{
      if(g.coins<item.price)return g
      const next=addTransaction(g,'spend',item.price,`Purchased: ${item.name}`)
      return {...next,inventory:{...next.inventory,[id]:(next.inventory[id]||0)+1}}
    });return true
  },[game.coins])
  const place=useCallback((item:PlacedFurniture)=>{
    const furniture=FURNITURE.find(f=>f.id===item.furnitureId)
    if(!furniture)return false
    const other=game.placed.filter(p=>p.instanceId!==item.instanceId)
    const used=other.filter(p=>p.furnitureId===item.furnitureId).length
    if(used>=(game.inventory[item.furnitureId]||0)||!canPlace(other,item,game.tier))return false
    setGame(g=>({...g,placed:[...g.placed.filter(p=>p.instanceId!==item.instanceId),item]}));return true
  },[game])
  const remove=useCallback((id:string)=>setGame(g=>({...g,placed:g.placed.filter(p=>p.instanceId!==id)})),[])
  const upgrade=useCallback(()=>{
    const next=TIERS.find(t => t.id === game.tier + 1);if(!next||game.coins<next.cost||levelFromXp(game.xp)<next.level)return false
    setGame(g=>{
      if(g.tier!==game.tier||g.coins<next.cost||levelFromXp(g.xp)<next.level)return g
      return {...addTransaction(g,'spend',next.cost,`Upgraded: ${next.name}`),tier:next.id}
    });return true
  },[game])
  const claimQuest=useCallback((id:string)=>{
    const today=new Date().toLocaleDateString('en-CA'),key=`${today}-${id}`
    if(game.claimedQuestIds.includes(key))return false
    const complete=tasks.filter(t=>t.completed).length
    if((id==='first'&&complete<1)||(id==='three'&&complete<3))return false
    setGame(g=>({...addTransaction(g,'earn',id==='first'?20:45,`Daily quest: ${id}`),xp:g.xp+20,claimedQuestIds:[...g.claimedQuestIds,key]}))
    return true
  },[game.claimedQuestIds,tasks])
  return <Context.Provider value={{game,ready,level:levelFromXp(game.xp),appearance,changeTheme,buy,place,remove,upgrade,claimQuest,setEnabled:(value)=>setGame(g=>({...g,enabled:value}))}}>{children}</Context.Provider>
}
export function useGame(){const c=useContext(Context);if(!c)throw Error('useGame requires GameProvider');return c}
