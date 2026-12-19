'use client'
import {Chibi} from '@/components/game/chibi'
import {GameHeader,GameNav,GameCard} from '@/components/game/game-ui'
import {useGame} from '@/components/game/game-provider'
import type {Appearance} from '@/lib/game/types'
const OPTIONS: {key:keyof Appearance;label:string;values:{value:string;name:string}[]}[]=[
{key:'skin',label:'Skin tone',values:['#f8d8be','#edc4a5','#c58b6c','#966447','#684b3b'].map(x=>({value:x,name:x}))},
{key:'hair',label:'Hair color',values:['#604535','#27272b','#b77b4d','#dec49d','#8b6178'].map(x=>({value:x,name:x}))},
{key:'eyes',label:'Eye color',values:['#384a44','#48362f','#728d9e','#72916c'].map(x=>({value:x,name:x}))},
{key:'outfit',label:'Outfit color',values:['#9db8a2','#e5b8af','#a4b8d0','#dec18f','#9d929f'].map(x=>({value:x,name:x}))},
{key:'hairstyle',label:'Hairstyle',values:['bob','bangs','side'].map(x=>({value:x,name:x}))},
{key:'accessory',label:'Accessory',values:['none','bow','glasses'].map(x=>({value:x,name:x}))},
]
export default function CharacterPage(){const {game,appearance}=useGame();return <div><GameHeader title="Character Studio" description="Make your very own little companion."/><div className="grid gap-5 lg:grid-cols-[minmax(280px,2fr)_3fr]"><GameCard className="flex flex-col items-center justify-center bg-[#e9eee4]"><Chibi appearance={game.appearance} size={240}/><label className="mt-4 text-sm font-bold text-[#385441]">Character name<input maxLength={24} className="mt-1 block w-full rounded-xl border border-[#cbd5c5] bg-white px-3 py-2" value={game.appearance.name} onChange={e=>appearance({name:e.target.value})}/></label><p className="mt-3 text-xs text-[#637c66]">Your changes save automatically.</p></GameCard><GameCard><h2 className="mb-4 text-xl font-extrabold text-[#344F3E]">Customize your look</h2><div className="grid gap-6 sm:grid-cols-2">{OPTIONS.map(o=><fieldset key={o.key}><legend className="mb-2 font-bold text-[#526b55]">{o.label}</legend><div className="flex flex-wrap gap-2">{o.values.map(v=><button key={v.value} title={v.name} aria-label={`${o.label}: ${v.name}`} aria-pressed={game.appearance[o.key]===v.value} onClick={()=>appearance({[o.key]:v.value})} className={`rounded-xl border-2 px-3 py-2 text-sm capitalize transition-transform hover:scale-105 ${game.appearance[o.key]===v.value?'border-[#456b4d] ring-2 ring-[#a4c4a0]':'border-[#deded3]'}`} style={v.value.startsWith('#')?{background:v.value,width:43,height:43}:{background:'#eff2e7'}}>{v.value.startsWith('#')?'':v.name}</button>)}</div></fieldset>)}</div></GameCard></div><GameNav/></div>}
