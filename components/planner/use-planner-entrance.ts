import { usePathname, useRouter } from 'next/navigation'
import { useRef } from 'react'

const duration = 1060
const easing = 'cubic-bezier(.42,0,.24,1)'

function waveEdge(width: number, progress: number) {
  // Keep the crest full and carry even its rightmost point past the viewport.
  const amplitude = Math.min(115, width * .12)
  const swell = amplitude * Math.sin(Math.PI * Math.min(progress, .5))
  const x = width * (1 - progress) - (amplitude + 2) * progress ** 2
  return (i: number) => x + swell * Math.sin(i * 2.4 + progress * 4)
}

// Matching path commands let the browser interpolate the wave between poses.
function wave(width: number, height: number, progress: number, anchor = 0) {
  const edge = waveEdge(width, progress)
  let d = 'M ' + anchor + ' 0 H ' + edge(0)
  for (let i = 1; i <= 5; i++) {
    const y = height * (i - .5) / 5
    d += ' C ' + edge(i-1) + ' ' + y + ' ' + edge(i) + ' ' + y + ' ' + edge(i) + ' ' + height*i/5
  }
  return 'path("' + d + ' H ' + anchor + ' Z")'
}

const steps = Array.from({length: 25}, (_,i) => i/24)

function animateDrops(
  layer: HTMLElement, wash: HTMLElement, liquid: HTMLElement, photoWidth: number,
  front?: KeyframeAnimationOptions, back?: KeyframeAnimationOptions,
) {
  const width = layer.clientWidth
  const height = layer.clientHeight
  const mobile = matchMedia('(max-width:740px)').matches
  const color = getComputedStyle(liquid).backgroundColor
  const droplets = [
    {row:.4, size:18, gap:82, side:-1, drift:0.12}, {row:1.85, size:24, gap:68, side:-1, drift:-0.09},
    {row:2.5, size:20, gap:54, side:-1, drift:0.06}, {row:4, size:28, gap:72, side:-1, drift:-0.14},
    {row:.5, size:23, gap:50, side:1, drift:-0.07}, {row:2, size:36, gap:57, side:1, drift:0.15},
    {row:3.5, size:27, gap:76, side:1, drift:-0.11}, {row:4.5, size:18, gap:54, side:1, drift:0.09},
  ]
  for (const {row, size, gap, side, drift} of droplets) {
    const timing = side < 0 ? front : back
    if (!timing) continue
    const dot = document.createElement('span')
    const diameter = size * (mobile ? 1.65 : 2.4)
    Object.assign(dot.style, {
      position:'absolute', left:'0', top:'0', borderRadius:'50%',
      width:diameter+'px', height:diameter+'px',
      backgroundColor: color,
    })
    // Leading drops stay inside the wash. Trailing drops float over the destination.
    const leading = side < 0
    const parent = leading ? wash : layer
    parent.append(dot)
    dot.animate(steps.map(t => {
      // Offset each drop's speed while keeping the same start and finish.
      const progress = t + drift * t * (1 - t)
      const edge = waveEdge(leading ? photoWidth : width, progress)
      const base = Math.floor(row)
      const center = edge(base) + (edge(base + 1) - edge(base)) * (row - base)
      const split = Math.min(1, t * 7, (1 - t) * 6)
      const clearance = Math.min(width * .08, 60)
      const x = center + side * 2 * (gap * (mobile ? .62 : 1) + clearance) * split
      const y = height * row / 5 + (8 + size / 5) * Math.sin(row + progress * (7 + drift * 10)) * split
      return {transform:'translate3d('+(x-diameter/2)+'px,'+(y-diameter/2)+'px,0) scale('+split+')'}
    }), {...timing, fill:'both'})
  }
}

async function waitForPage(selector: string) {
  const deadline = performance.now() + 4000
  await new Promise<void>(resolve => {
    function ready() {
      if (document.querySelector(selector) || performance.now() > deadline) resolve()
      else requestAnimationFrame(ready)
    }
    requestAnimationFrame(ready)
  })
}

function curtain(page: HTMLElement) {
  const panel = page.querySelector<HTMLElement>('.welcome-card')!
  const rect = panel.getBoundingClientRect()
  const layer = document.createElement('div')
  layer.className = 'welcome-curtain'
  layer.setAttribute('aria-hidden', 'true')

  // Keep the outgoing screen in place while Next mounts the dashboard underneath.
  const wash = document.createElement('div')
  wash.style.cssText = 'position:absolute;inset:0;overflow:hidden;background:' + getComputedStyle(panel).backgroundColor
  const copy = panel.cloneNode(true) as HTMLElement
  copy.inert = true
  copy.querySelectorAll('[id]').forEach(node => { node.id = 'exit-' + node.id })
  const mobile = matchMedia('(max-width:740px)').matches
  const scene = copy.querySelector<HTMLElement>('.welcome-view')!
  scene.style.clipPath = mobile ? 'url(#exit-welcome-wave-mobile)' : 'url(#exit-welcome-wave)'
  Object.assign(copy.style, {
    position:'absolute', width:rect.width+'px', top:rect.top+'px', left:rect.left+'px',
    background:'transparent',
  })
  if (!mobile) {
    scene.style.position = 'relative'
    scene.style.top = -rect.top+'px'
  }
  // The liquid covers the stationary photo while its trailing edge reveals the dashboard.
  const liquid = document.createElement('div')
  liquid.className = 'welcome-liquid'
  Object.assign(liquid.style, {
    position:'absolute', inset:'0', backgroundColor:wash.style.backgroundColor,
    clipPath:'inset(0 0 0 100%)',
  })
  wash.append(copy, liquid)
  layer.append(wash)
  document.body.append(layer)

  const controls = copy.querySelector<HTMLElement>('.welcome-fields,.home-panel')!
  controls.animate([
    {opacity:1, filter:'blur(0px)'},
    {opacity:.62, filter:'blur(5px)', offset:.32},
    {opacity:0, filter:'blur(14px)'}
  ], {duration:280, easing:'cubic-bezier(.25,.55,.42,1)', fill:'forwards'})
  scene.querySelector('.welcome-mode')?.animate(
    [{opacity:1},{opacity:0}], {duration:140,fill:'forwards'}
  )

  async function reveal() {
    const width = layer.clientWidth
    const height = layer.clientHeight
    const timing = {duration, easing, fill:'forwards' as const}
    const photoWidth = scene.getBoundingClientRect().right
    // Sample the crests and midpoints of the same curves used for the wipe.
    const front = {...timing, duration: duration * .83}
    const back = {...timing, delay: 105}
    animateDrops(layer, wash, liquid, photoWidth, front, back)
    const cover = liquid.animate(steps.map(t => ({
      clipPath: wave(photoWidth, height, t, photoWidth)
    })), front)
    const reveal = wash.animate(steps.map(t => ({
      clipPath: wave(width, height, t)
    })), back)
    await Promise.all([cover.finished, reveal.finished])
  }
  return {layer,reveal}
}

export function usePlannerEntrance() {
  const router = useRouter()
  const pathname = usePathname()
  const running = useRef(false)
  return async (save?: () => Promise<void>, destination: '/dashboard' | '/calendar' | '/tasks' = '/dashboard') => {
    if (running.current) return
    running.current = true
    const page = document.querySelector<HTMLElement>('.welcome-page')
    let overlay: ReturnType<typeof curtain> | undefined
    try {
      if (page && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
        overlay = curtain(page)
        page.inert = true
      }
      await save?.()
      if (pathname === '/') {
        if (save) router.replace('/dashboard')
        else router.push(destination)
      }
      if (!overlay) return
      await waitForPage('.journal-main')
      await overlay.reveal()
    } finally {
      overlay?.layer.remove()
      if (page) page.inert = false
      running.current = false
    }
  }
}

export function useHomeTransition() {
  const router = useRouter()
  return async (event: { preventDefault(): void }) => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    event.preventDefault()
    if (document.querySelector('.welcome-curtain')) return

    // Mirror only the liquid so the planner and Home stay upright and still.
    const layer = document.createElement('div')
    layer.className = 'welcome-curtain'
    layer.setAttribute('aria-hidden', 'true')
    layer.style.transform = 'scaleX(-1)'
    const liquid = document.createElement('div')
    liquid.className = 'welcome-liquid welcome-card'
    liquid.style.cssText = 'position:absolute;inset:0;clip-path:inset(0 0 0 100%)'
    layer.append(liquid)
    document.body.append(layer)
    let navigated = false
    try {
      const width = layer.clientWidth
      const height = layer.clientHeight
      const timing = {duration: duration * .56, easing, fill:'forwards' as const}
      animateDrops(layer, layer, liquid, width, timing)
      await liquid.animate(steps.map(t => ({
        clipPath: wave(width, height, t, width)
      })), timing).finished
      router.push('/')
      navigated = true
      await waitForPage('.welcome-page')
      animateDrops(layer, layer, liquid, width, undefined, timing)
      await liquid.animate(steps.map(t => ({
        clipPath: wave(width, height, t)
      })), timing).finished
    } finally {
      layer.remove()
      if (!navigated) router.push('/')
    }
  }
}
