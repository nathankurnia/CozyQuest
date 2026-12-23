export type ThemeId = 'modern' | 'japanese' | 'scandinavian' | 'korean' | 'academia'
export type HousingTier = 1 | 2 | 3 | 4 | 5
export type FurnitureCategory = 'bed' | 'desk' | 'chair' | 'plant' | 'lighting' | 'decor'
export type Furniture = { id: string; name: string; icon: string; price: number; category: FurnitureCategory; theme: ThemeId | 'all'; width: number; depth: number; color: string }
export type PlacedFurniture = { instanceId: string; furnitureId: string; x: number; y: number; rotation: 0 | 1 }
export type Appearance = { eyeSpacing?: number; artFace?: string; artHair?: string; artEyes?: string; artRoom?: string; name: string; skin: string; hair: string; hairstyle: string; eyes: string; outfit: string; accessory: string }
export type LedgerEntry = { id: string; kind: 'earn' | 'spend'; amount: number; label: string; date: string }
export type GameData = { version: 1; enabled: boolean; coins: number; xp: number; appearance: Appearance; tier: HousingTier; theme: ThemeId; inventory: Record<string, number>; placed: PlacedFurniture[]; rewardedTaskIds: string[]; rewardedFocusIds?: string[]; claimedQuestIds: string[]; ledger: LedgerEntry[] }
export const TIERS = [
  { id: 1, name: 'Starter Room', cost: 0, level: 1, columns: 6, rows: 6 },
  { id: 2, name: 'Studio Apartment', cost: 250, level: 2, columns: 8, rows: 8 },
  { id: 3, name: 'City Apartment', cost: 900, level: 4, columns: 10, rows: 10 },
  { id: 4, name: 'Luxury Loft', cost: 2500, level: 7, columns: 12, rows: 12 },
  { id: 5, name: 'Dream Home', cost: 6000, level: 10, columns: 14, rows: 14 },
] as const
export const THEMES: { id: ThemeId; name: string; wall: string; floor: string; accent: string }[] = [
  { id: 'modern', name: 'Modern Cozy', wall: '#f4e8d1', floor: '#d7b38a', accent: '#8ca995' },
  { id: 'japanese', name: 'Japanese Traditional', wall: '#e8d8b9', floor: '#bead78', accent: '#8b6c53' },
  { id: 'scandinavian', name: 'Scandinavian', wall: '#eef0e8', floor: '#d7c4a5', accent: '#a8b8a2' },
  { id: 'korean', name: 'Korean Pastel', wall: '#f6e3e6', floor: '#e8c9b4', accent: '#c7adc8' },
  { id: 'academia', name: 'Dark Academia', wall: '#a79b85', floor: '#805f49', accent: '#5b634d' },
]
export const FURNITURE: Furniture[] = [
  { id:'basic-bed',name:'Cozy Bed',icon:'🛏️',price:0,category:'bed',theme:'all',width:2,depth:2,color:'#ecd0aa' },
  { id:'small-desk',name:'Writing Desk',icon:'🪑',price:0,category:'desk',theme:'all',width:2,depth:1,color:'#b58b65' },
  { id:'plant',name:'Potted Fern',icon:'🪴',price:35,category:'plant',theme:'all',width:1,depth:1,color:'#b1c59d' },
  { id:'lamp',name:'Warm Lamp',icon:'💡',price:45,category:'lighting',theme:'all',width:1,depth:1,color:'#eedba5' },
  { id:'rug',name:'Soft Rug',icon:'🧶',price:55,category:'decor',theme:'all',width:2,depth:2,color:'#d6b8a6' },
  { id:'shelf',name:'Book Shelf',icon:'📚',price:75,category:'decor',theme:'all',width:2,depth:1,color:'#ab9279' },
  { id:'tatami',name:'Tatami Mat',icon:'🍵',price:90,category:'decor',theme:'japanese',width:2,depth:2,color:'#bac19b' },
  { id:'bonsai',name:'Bonsai',icon:'🌳',price:115,category:'plant',theme:'japanese',width:1,depth:1,color:'#779579' },
  { id:'sofa',name:'Modern Sofa',icon:'🛋️',price:135,category:'chair',theme:'modern',width:2,depth:1,color:'#d9c8b0' },
  { id:'oak-chair',name:'Oak Lounge Chair',icon:'🪑',price:110,category:'chair',theme:'scandinavian',width:1,depth:1,color:'#cba87d' },
  { id:'pink-lamp',name:'Blush Lamp',icon:'💗',price:85,category:'lighting',theme:'korean',width:1,depth:1,color:'#eccad3' },
  { id:'vintage-desk',name:'Vintage Desk',icon:'📜',price:165,category:'desk',theme:'academia',width:2,depth:1,color:'#816348' },
]
export const defaultGame: GameData = {
  version:1, enabled:true, coins:0, xp:0,
  appearance:{name:'Explorer',skin:'#edc4a5',hair:'#604535',hairstyle:'bob',eyes:'#384a44',outfit:'#9db8a2',accessory:'none'},
  tier:1,theme:'modern',inventory:{'basic-bed':1,'small-desk':1},
  placed:[{instanceId:'starter-bed',furnitureId:'basic-bed',x:0,y:0,rotation:0},{instanceId:'starter-desk',furnitureId:'small-desk',x:3,y:0,rotation:0}],
  rewardedTaskIds:[],claimedQuestIds:[],ledger:[],
}
export const levelFromXp = (xp: number) => Math.floor(Math.sqrt(Math.max(0,xp)/40))+1
export function footprint(p: PlacedFurniture) {
  const item = FURNITURE.find(f=>f.id===p.furnitureId)!
  return p.rotation ? {w:item.depth,h:item.width} : {w:item.width,h:item.depth}
}
export function canPlace(placed: PlacedFurniture[], candidate: PlacedFurniture, tier: HousingTier) {
  const bounds=TIERS[tier-1], f=footprint(candidate)
  if(candidate.x<0||candidate.y<0||candidate.x+f.w>bounds.columns||candidate.y+f.h>bounds.rows) return false
  return !placed.some(p=>{
    if(p.instanceId===candidate.instanceId) return false
    const other=footprint(p)
    return candidate.x<p.x+other.w && candidate.x+f.w>p.x && candidate.y<p.y+other.h && candidate.y+f.h>p.y
  })
}
