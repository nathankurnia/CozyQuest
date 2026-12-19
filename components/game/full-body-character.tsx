import type { Appearance } from '@/lib/game/types'
import catalog from '@/lib/game/studio-assets.json'

// Offsets on the original 560 × 1010 canvas, measured from the common eye line.
const eyeLift: Record<string, number> = {
  classic: 4, ponytail: 4, 'twin-tails': 4,
  'long-straight': 16, 'soft-bob': 14, short: 12, wavy: 14,
}

const choice = (id: string | undefined, options: string[]) =>
  id && options.includes(id) ? id : options[0]

// Pupil centers measured on each unshifted 560 × 1010 eye layer.
const centers: Record<string, [number, number, number]> = {
  brown: [227,336,319], 'cat-eye': [224,335,313], 'wide-brown': [220,340,312],
  droopy: [227,335,312], almond: [224,334,315], sleepy: [224,337,318], sparkling: [228,333,319],
}
export const maxEyeShift = 16
export function FullBodyCharacter({ look, guides = false }: { look: Appearance; guides?: boolean }) {
  const hair = choice(look.artHair, catalog.hair)
  const face = choice(look.artFace, catalog.faces)
  const eyes = choice(look.artEyes, catalog.eyes)
  const lift = eyeLift[hair] ?? 0
  const shift = Math.max(-maxEyeShift, Math.min(maxEyeShift, look.eyeSpacing ?? 0))
  const [left, right, y] = centers[eyes] ?? centers.brown
  const offset = (pixels: number) => `translateY(${-100 * pixels / 1010}%)`
  // The upper 31% of the expression layer contains only the eyebrows.
  const layers = [
    { id: 'body' }, { id: hair },
    { id: face, style: { clipPath: 'inset(31% 0 0)' } },
    { id: face, style: { clipPath: 'inset(0 0 69%)', transform: offset(lift * 0.75) } },
    ...[-1, 1].map(side => ({
      id: eyes, style: {
        clipPath: side < 0 ? 'inset(0 50% 0 0)' : 'inset(0 0 0 50%)',
        transform: offset(lift) + ' translateX(' + (side * shift * 100 / 560) + '%)',
      },
    })),
  ]
  return <div role="img" aria-label={look.name || 'Character'} className="relative aspect-[560/1010] w-full">
    {layers.map(({ id, style }, index) => <img key={index} alt="" draggable={false} style={style}
      src={'/images/studio/layers/' + id + '.webp'} className="pointer-events-none absolute inset-0 size-full" />)}
    {guides && <svg aria-hidden="true" viewBox="0 0 560 1010" className="pointer-events-none absolute inset-0 size-full">
      <line x1={left-20} x2={right+20} y1={y-lift} y2={y-lift} stroke="#29776e" strokeWidth="2" strokeDasharray="5 5" />
      {[left,right].map(x => <g key={x} fill="none" strokeWidth="3">
        <circle cx={x} cy={y-lift} r="8" stroke="white" />
        <circle cx={x} cy={y-lift} r="6" stroke="#19635d" />
      </g>)}
    </svg>}
  </div>
}

