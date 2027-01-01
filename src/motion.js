import { useLayoutEffect } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { MotionPathPlugin } from 'gsap/MotionPathPlugin'

gsap.registerPlugin(ScrollTrigger, MotionPathPlugin)

// The JSX and CSS are the finished state. Movement is only added under this query.
export const MOTION = '(prefers-reduced-motion: no-preference)'
export { gsap, ScrollTrigger }

// Distance along the path to each station, as a fraction. Bends mean it isn't simply week / 39.
function fractions(d, points) {
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path')
  path.setAttribute('d', d)
  const length = path.getTotalLength()
  const samples = []
  for (let l = 0; l <= length; l += 2) samples.push([l / length, path.getPointAtLength(l)])
  return points.map(([x, y]) => samples.reduce((best, s) =>
    Math.hypot(s[1].x - x, s[1].y - y) < Math.hypot(best[1].x - x, best[1].y - y) ? s : best)[0])
}

// A train that follows the scroll along one map, marking each week it reaches with data-passed.
export function useScrollTrain(ref, width, d, points, start) {
  useLayoutEffect(() => {
    const mm = gsap.matchMedia()
    mm.add(`${width} and ${MOTION}`, () => {
      const svg = ref.current
      const at = fractions(d, points)
      const weeks = svg.querySelectorAll('[data-week]')
      const light = (p) => weeks.forEach((w, i) => w.toggleAttribute('data-passed', at[i] <= p + 0.002))
      svg.setAttribute('data-train', '')
      const train = svg.querySelector('.map-train')
      // Turn around the train's centre; GSAP's default for SVG is the corner of its box.
      gsap.set(train, { transformOrigin: '50% 50%' })
      // autoRotate supplies the heading, so drop the static one while animating.
      const body = train.firstElementChild
      const still = body.getAttribute('transform')
      body.removeAttribute('transform')
      gsap.to(train, {
        motionPath: { path: d, autoRotate: true },
        ease: 'none',
        onUpdate() { light(this.progress()) },
        scrollTrigger: { trigger: svg, start, end: 'bottom bottom', scrub: 0.4 },
      })
      light(0)
      document.fonts.ready.then(() => ScrollTrigger.refresh())
      return () => {
        svg.removeAttribute('data-train')
        body.setAttribute('transform', still)
        weeks.forEach((w) => w.removeAttribute('data-passed'))
      }
    })
    return () => mm.revert()
  }, [])
}
