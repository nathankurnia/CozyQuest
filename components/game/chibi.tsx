'use client'
import type {Appearance} from '@/lib/game/types'
export function Chibi({appearance, size=220, wave=false}:{appearance:Appearance;size?:number;wave?:boolean}) {
  const {skin,hair,eyes,outfit,hairstyle,accessory}=appearance
  return <svg role="img" aria-label={`${appearance.name}, your customized chibi avatar`} width={size} height={size*1.2} viewBox="0 0 160 190" xmlns="http://www.w3.org/2000/svg" className="drop-shadow-md">
    <ellipse cx="80" cy="178" rx="44" ry="8" fill="#6b705d" opacity=".15"/>
    {/* back hair */}<path d="M39 75 Q28 14 81 13 Q133 12 123 80 L117 113 Q100 124 90 106 L56 109 Q37 111 39 75" fill={hair} stroke="#514639" strokeWidth="2"/>
    {/* legs and shoes */}<path d="M60 135 L58 168 Q66 175 74 168 L80 143 L87 168 Q95 175 103 166 L101 134" fill={skin} stroke="#8e7162" strokeWidth="2"/><ellipse cx="65" cy="170" rx="13" ry="6" fill="#685d57"/><ellipse cx="96" cy="170" rx="13" ry="6" fill="#685d57"/>
    {/* shirt */}<path d="M60 101 Q46 100 40 114 L34 135 L50 140 L56 130 L54 148 Q80 158 107 147 L104 129 L113 139 L126 132 L116 111 Q108 100 98 101 L91 93 L68 93Z" fill={outfit} stroke="#6c7467" strokeWidth="2"/>
    <path d="M69 97 Q80 108 92 97" fill="none" stroke="#e7e5dd" strokeWidth="4"/>
    {/* arms */}<path d="M42 133 L35 146 Q31 157 40 159 Q49 159 49 145 L52 132" fill={skin} stroke="#8e7162" strokeWidth="1.6"/><path d={wave?'M112 130 L130 92 Q139 81 143 90 L126 145':'M111 131 L117 147 Q119 159 128 156 Q134 151 128 143 L124 130'} fill={skin} stroke="#8e7162" strokeWidth="1.6"/>
    {/* head */}<ellipse cx="80" cy="66" rx="42" ry="45" fill={skin} stroke="#977967" strokeWidth="2"/>
    <ellipse cx="50" cy="82" rx="8" ry="5" fill="#d99592" opacity=".35"/><ellipse cx="109" cy="82" rx="8" ry="5" fill="#d99592" opacity=".35"/>
    <ellipse cx="65" cy="67" rx="5" ry="8" fill={eyes}/><ellipse cx="95" cy="67" rx="5" ry="8" fill={eyes}/><circle cx="66" cy="64" r="2" fill="white"/><circle cx="96" cy="64" r="2" fill="white"/>
    <path d="M75 86 Q80 92 85 86" fill="none" stroke="#8b6260" strokeWidth="2" strokeLinecap="round"/>
    {/* front hair */}{hairstyle==='bob'?<path d="M38 66 Q29 17 73 18 Q106 8 122 41 L121 71 L113 57 L109 37 Q97 59 47 57 L43 91 L36 84Z" fill={hair} stroke="#514639" strokeWidth="2"/>:hairstyle==='bangs'?<path d="M36 64 Q32 11 84 14 Q129 13 122 63 L112 55 L108 45 L92 58 L82 44 L67 58 L55 45 L44 70Z" fill={hair} stroke="#514639" strokeWidth="2"/>:<path d="M39 61 Q32 20 72 18 Q119 13 123 57 L115 49 Q95 38 81 27 Q67 54 43 57Z" fill={hair} stroke="#514639" strokeWidth="2"/>}
    {accessory==='bow'&&<><path d="M105 25 Q126 4 126 28 Q132 49 105 34 Q82 44 87 23 Q96 8 105 25" fill="#eaa6a0" stroke="#9b706e" strokeWidth="2"/><circle cx="106" cy="29" r="5" fill="#eec2a5"/></>}
    {accessory==='glasses'&&<g stroke="#765d51" fill="none" strokeWidth="2"><circle cx="65" cy="69" r="12"/><circle cx="95" cy="69" r="12"/><path d="M77 68 H83 M53 66 L43 61 M107 66 L117 61"/></g>}
  </svg>
}
