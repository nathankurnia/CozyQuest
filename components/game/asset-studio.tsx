'use client'

import { useState } from 'react'
import { useGame } from './game-provider'
import { FullBodyCharacter, maxEyeShift } from './full-body-character'
import { GameNav } from './game-ui'
import catalog from '@/lib/game/studio-assets.json'

const asset = (id: string) => '/images/studio/' + id + '.webp'
const label = (id: string) => id.replace(/-/g, ' ')

export function AssetStudio({ section }: { section: 'room' | 'character' }) {
  const { game, appearance, ready } = useGame()
  const [guides, setGuides] = useState(false)
  const look = game.appearance
  const hair = look.artHair ?? catalog.hair[0]
  const eyes = look.artEyes ?? catalog.eyes[0]
  const face = look.artFace ?? catalog.faces[0]
  const room = look.artRoom ?? catalog.rooms[0]
  const inRoom = section === 'room'
  return <section className={inRoom ? undefined : "character-studio"}><h1 className="mb-5 font-display text-3xl font-bold">{inRoom ? 'Room choices' : 'Character studio'}</h1>
    <div className="grid items-start gap-5 md:grid-cols-2">
      <div role="img" aria-label={inRoom ? label(room) + ' with ' + look.name : look.name + ', ' + label(hair) + ', ' + label(eyes)}
        className="relative grid aspect-square place-items-center overflow-hidden rounded-2xl border bg-[#efe9dc]">
        {inRoom && <img className="absolute size-full object-contain" src={asset(room)} alt="" />}
        <div className={inRoom ? 'absolute bottom-[17%] left-[44%] w-[19%]' : 'w-[51%]'}><FullBodyCharacter look={look} guides={!inRoom && guides} /></div>
      </div>
      <div role={inRoom ? undefined : "region"} aria-label={inRoom ? undefined : "Character options"} tabIndex={inRoom ? undefined : 0} className="space-y-5 rounded-2xl border bg-card p-5">
        {!inRoom && <label className="block font-semibold">Character name<input disabled={!ready} maxLength={24} value={look.name} onChange={e => appearance({name:e.target.value})} className="mt-2 block w-full rounded-lg border px-3 py-2" /></label>}
        {!inRoom && <fieldset disabled={!ready} className="space-y-2">
          <legend className="font-semibold">Eye placement</legend>
          <label htmlFor="eye-spacing" className="text-sm">Eye spacing</label>
          <input id="eye-spacing" type="range" min={-maxEyeShift} max={maxEyeShift} step={1}
            value={look.eyeSpacing ?? 0} onChange={e => appearance({eyeSpacing: e.target.valueAsNumber})}
            className="block w-full accent-primary" />
          <div className="flex justify-between text-xs"><span>Closer</span><span>Wider</span></div>
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <label className="flex items-center gap-2"><input type="checkbox" checked={guides}
              onChange={e => setGuides(e.target.checked)} />Show eye guides</label>
            <button type="button" className="underline" onClick={() => appearance({eyeSpacing: 0})}>Reset spacing</button>
          </div>
        </fieldset>}
        {(inRoom ? ['rooms'] as const : ['faces','eyes','hair'] as const).map(group => <fieldset disabled={!ready} key={group}>
          <legend className="mb-2 font-semibold">{{rooms:'Interior',faces:'Face',hair:'Hairstyle',eyes:'Eyes'}[group]}</legend>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">{catalog[group].map(id => {
            const selected = id === ({rooms:room,faces:face,hair,eyes})[group]
            return <button key={id} type="button" aria-pressed={selected}
              onClick={() => appearance({[({rooms:'artRoom',faces:'artFace',hair:'artHair',eyes:'artEyes'})[group]]:id})}
              className="rounded-xl border bg-background p-2 text-sm capitalize aria-pressed:border-primary aria-pressed:ring-1 aria-pressed:ring-primary">
              <img src={asset(id)} alt="" className="mx-auto aspect-square w-full max-w-24 object-contain" />{label(id)}</button>
          })}</div></fieldset>)}
      </div>
    </div><GameNav /></section>
}
