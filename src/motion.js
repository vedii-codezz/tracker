import { useLayoutEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

// The JSX and CSS are the finished state. Movement is only added under this query.
export const MOTION = '(prefers-reduced-motion: no-preference)'
export { gsap }

// The track, and how far along it each stop is. Bends mean that isn't simply week / 39.
function measure(d, stops) {
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path')
  path.setAttribute('d', d)
  const samples = []
  for (let l = 0, length = path.getTotalLength(); l <= length; l += 2) samples.push([l, path.getPointAtLength(l)])
  const at = stops.map(([x, y]) => samples.reduce((best, s) =>
    Math.hypot(s[1].x - x, s[1].y - y) < Math.hypot(best[1].x - x, best[1].y - y) ? s : best)[0])
  return { path, at }
}

// Puts a train at stops[week] on the path d. It starts there, then runs along the track when week changes.
export function useTrain(ref, d, stops, week) {
  const train = useRef(null)
  useLayoutEffect(() => {
    if (!train.current) {
      const track = measure(d, stops)
      train.current = { ...track, l: track.at[week] }
    }
    const t = train.current
    const draw = () => {
      const p = t.path.getPointAtLength(t.l)
      // Heading is taken across a short span so the train eases round the corners.
      const a = t.path.getPointAtLength(t.l - 8)
      const b = t.path.getPointAtLength(t.l + 8)
      const angle = Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI
      ref.current.setAttribute('transform', `translate(${p.x} ${p.y}) rotate(${angle})`)
    }
    if (!matchMedia(MOTION).matches) t.l = t.at[week]
    draw()
    if (t.l === t.at[week]) return
    // Killing on the next change leaves t.l where it was, so quick ticks carry on from there.
    const run = gsap.to(t, { l: t.at[week], duration: 1, ease: 'power2.out', onUpdate: draw })
    return () => run.kill()
  }, [week])
}
