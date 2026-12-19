'use client'
import {useState} from 'react'
import { FullBodyCharacter } from './full-body-character'
import {useGame} from '@/components/game/game-provider'
import {GameHeader,GameCard,GameNav} from '@/components/game/game-ui'
import {FURNITURE,TIERS,THEMES,footprint,type PlacedFurniture} from '@/lib/game/types'

export default function RoomPage(){
  const {game,level,place,remove,upgrade,changeTheme}=useGame()
  const [chosen,setChosen]=useState<string|null>(null)
  const [selected,setSelected]=useState<string|null>(null)
  const [rotation,setRotation]=useState<0|1>(0)
  const [feedback,setFeedback]=useState('Choose an unplaced item below, then click an empty tile to place it.')
  const tier=TIERS[game.tier-1], next=TIERS.find(t => t.id === game.tier + 1), theme=THEMES.find(t=>t.id===game.theme)!
  // Fixed isometric projection. Both placed object anchors and tiles use the same logical grid.
  const tileW=36,tileH=18,cx=400,cy=105
  const point=(x:number,y:number)=>({x:cx+(x-y)*tileW/2,y:cy+(x+y)*tileH/2})
  const perimeter=[point(0,0),point(tier.columns,0),point(tier.columns,tier.rows),point(0,tier.rows)]
  const owned=FURNITURE.filter(f=>(game.inventory[f.id]||0)>0)
  const placeAt=(x:number,y:number)=>{
    if(!chosen)return
    const item:PlacedFurniture={instanceId:crypto.randomUUID(),furnitureId:chosen,x,y,rotation}
    if(place(item)){setFeedback('Furniture placed! Select another item or move a placed object.');setChosen(null)}
    else setFeedback('That tile is occupied, outside the room, or you have placed all owned copies.')
  }
  const moveAt=(x:number,y:number)=>{
    if(!selected){placeAt(x,y);return}
    const old=game.placed.find(p=>p.instanceId===selected)
    if(!old)return
    if(place({...old,x,y,rotation})){setFeedback('Furniture moved.');setSelected(null)}
    else setFeedback('Cannot move furniture to that tile.')
  }
  return <div><GameHeader title="My Little Room" description="Decorate your space and slowly build your dream home."/>
    <div className="grid gap-5 xl:grid-cols-[minmax(0,3fr)_minmax(270px,1fr)]">
      <GameCard>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2"><div><h2 className="text-xl font-extrabold text-[#35533c]">{tier.name}</h2><p className="text-xs text-[#778971]">Tier {game.tier} of 5 · {tier.columns} × {tier.rows} floor</p></div><span className="rounded-full bg-[#e6eedf] px-3 py-1 text-sm font-semibold text-[#4c6c52]">{theme.name}</span></div>
        <div className="relative overflow-hidden rounded-[22px] border border-[#d6dccb]" style={{background:'linear-gradient(#d7e6df 0%, #f4f0e0 65%, #e9e4d5 100%)'}}>
          <svg viewBox="0 0 800 440" width="100%" role="img" aria-label="Interactive isometric apartment floor: select furniture and click tiles to place it" style={{touchAction:'manipulation'}}>
            <ellipse cx="400" cy="255" rx="275" ry="125" fill="#506049" opacity=".1"/>
            <polygon points={perimeter.map(p=>`${p.x},${p.y}`).join(' ')} fill={theme.floor} stroke="#8e886e" strokeWidth="3"/>
            {/* north and west walls, behind the floor */}
            <path d={`M ${point(0,0).x} ${point(0,0).y} L ${point(tier.columns,0).x} ${point(tier.columns,0).y} l 0 -76 L ${point(0,0).x} ${point(0,0).y-76} Z`} fill={theme.wall} stroke="#ac9e84" strokeWidth="2" opacity=".65"/>
            <path d={`M ${point(0,0).x} ${point(0,0).y} L ${point(0,tier.rows).x} ${point(0,tier.rows).y} l 0 -76 L ${point(0,0).x} ${point(0,0).y-76} Z`} fill={theme.wall} stroke="#ac9e84" strokeWidth="2" opacity=".7"/>
            {Array.from({length:tier.columns},(_,x)=>Array.from({length:tier.rows},(_,y)=>{
              const pts=[point(x,y),point(x+1,y),point(x+1,y+1),point(x,y+1)]
              return <polygon key={`${x}-${y}`} points={pts.map(p=>`${p.x},${p.y}`).join(' ')} stroke="#775c3d" strokeOpacity=".22" fill={chosen||selected?'#d6f4b0':'transparent'} fillOpacity=".06" className="cursor-pointer hover:fill-[#b8d7b0] hover:fill-opacity-60" onClick={()=>moveAt(x,y)}><title>Tile {x+1}, {y+1}</title></polygon>
            }))}
            {[...game.placed].sort((a,b)=>(a.x+a.y)-(b.x+b.y)).map(p=>{
              const f=FURNITURE.find(i=>i.id===p.furnitureId)!,fp=footprint(p),pos=point(p.x+fp.w/2,p.y+fp.h/2)
              const isSelected=p.instanceId===selected
              return <g key={p.instanceId} transform={`translate(${pos.x},${pos.y-14})`} onClick={()=>{setSelected(p.instanceId);setChosen(null);setRotation(p.rotation);setFeedback('Select a new tile to move this object, or use Remove.')}} style={{cursor:'pointer'}}>
                <ellipse cy="16" rx={fp.w*12+10} ry={fp.h*6+5} fill="#413a2e" opacity=".2"/>
                <rect x={-fp.w*12-9} y={-fp.h*11-19} width={fp.w*24+18} height={fp.h*15+22} rx="8" fill={f.color} stroke={isSelected?'#477e50':'#947a60'} strokeWidth={isSelected?4:1.5} opacity=".92"/>
                <text y={3} fontSize={Math.min(33,fp.w*16+10)} textAnchor="middle">{f.icon}</text>
                <title>{f.name}: click to select</title>
              </g>
            })}
          </svg>
          <div className="pointer-events-none absolute bottom-[16%] left-[46%] w-[9%]"><FullBodyCharacter look={game.appearance} /></div>
        </div>
        <p role="status" className="mt-3 min-h-10 text-sm text-[#667c65]">{feedback}</p>
        <div className="mt-2 flex flex-wrap gap-2">
          <button onClick={()=>setRotation(r=>r?0:1)} className="rounded-xl border bg-[#f4f1e7] px-4 py-2 text-sm font-bold text-[#4a694b]">↻ Rotate 90°</button>
          <button disabled={!selected} onClick={()=>{if(selected)remove(selected);setSelected(null);setFeedback('Item returned to inventory.')}} className="rounded-xl border bg-[#f4f1e7] px-4 py-2 text-sm font-bold text-[#4a694b] disabled:opacity-40">Remove selected</button>
          <button onClick={()=>{setSelected(null);setChosen(null)}} className="rounded-xl border bg-[#f4f1e7] px-4 py-2 text-sm font-bold text-[#4a694b]">Cancel selection</button>
        </div>
        <h3 className="mb-2 mt-6 font-extrabold text-[#36553e]">Your furniture inventory</h3>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">{owned.map(f=>{
          const placedCount=game.placed.filter(p=>p.furnitureId===f.id).length, available=(game.inventory[f.id]||0)-placedCount
          return <button key={f.id} disabled={available<=0} onClick={()=>{setChosen(f.id);setSelected(null);setRotation(0);setFeedback(`Now click an empty tile to place ${f.name}.`)}} className={`rounded-xl border-2 p-3 text-left text-sm disabled:opacity-50 ${chosen===f.id?'border-[#4b8755] bg-[#deecda]':'border-[#e3ddcc] bg-[#faf7eb]'}`}><span className="text-2xl">{f.icon}</span><span className="ml-2 font-semibold">{f.name}</span><div className="text-xs text-[#74816d]">Available: {available} / {game.inventory[f.id]}</div></button>
        })}</div>
      </GameCard>
      <div className="space-y-5"><GameCard><h2 className="mb-3 text-lg font-extrabold text-[#35543c]">Room aesthetic</h2><label className="text-sm font-semibold text-[#607861]">Interior theme<select className="mt-1 w-full rounded-xl border border-[#c5d2bf] bg-white p-3" value={game.theme} onChange={e=>changeTheme(e.target.value as typeof game.theme)}>{THEMES.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}</select></label><p className="mt-3 text-xs text-[#788776]">Change wall and floor colors; mix furniture from any collection.</p></GameCard>
        <GameCard><h2 className="mb-2 text-lg font-extrabold text-[#35543c]">Your next home 🏡</h2>{next?<><h3 className="font-bold">{next.name}</h3><p className="mt-1 text-sm text-[#6d816e]">🪙 {next.cost} coins · Level {next.level} required</p><p className="mt-1 text-xs text-[#7c877a]">Your level: {level}. Your coins: {game.coins}.</p><button disabled={game.coins<next.cost||level<next.level} onClick={()=>{if(upgrade())setFeedback('Your new home is ready!')}} className="mt-4 w-full rounded-xl bg-[#4b7252] px-4 py-3 font-bold text-white disabled:opacity-40">Upgrade home</button></>:<p className="text-sm">You've reached the dream home tier!</p>}</GameCard>
      </div>
    </div><GameNav/>
  </div>
}
