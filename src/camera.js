import { useEffect, useLayoutEffect, useRef } from 'react'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { MOTION, gsap } from './motion.js'

gsap.registerPlugin(ScrollTrigger)
// a phone's address bar sliding away must not re-measure the page mid-scroll
ScrollTrigger.config({ ignoreMobileResize: true })

const clamp = gsap.utils.clamp(0, 1)
const blend = (a, b, t) => a + (b - a) * t

// Scene 1: the hero is pinned for a screen while the camera dives into a black spot on the
// top map, and "This week" comes out of that black. Without this the page is the normal one.
function station(pin, hero, week) {
  const strip = hero.querySelector('.strip')
  const intro = hero.querySelector('.intro')
  const nav = hero.querySelector('nav')
  let from = null // where the strip was scrolled sideways before the zoom took it home
  let top = 0 // the hero's top on screen while pinned

  const show = (el, opacity) => { el.style.opacity = opacity === 1 ? '' : opacity }

  function apply(p) {
    // measuring can leave the top of the page a hair past 0
    const zoom = p < 0.001 ? 0 : clamp(p / 0.7)
    const arrive = clamp((p - 0.7) / 0.25)
    show(intro, 1 - clamp(p / 0.15))
    show(nav, 1 - clamp((p - 0.65) / 0.2))
    show(week, arrive)
    week.style.pointerEvents = arrive ? '' : 'none'
    week.style.transform = arrive === 1 ? '' : `scale(${blend(0.94, 1, arrive)})`
    hero.style.background = zoom === 1 ? 'var(--base)' : ''
    hero.style.borderColor = zoom === 1 ? 'transparent' : ''

    if (!zoom) {
      if (from !== null) strip.scrollLeft = from
      from = null
      strip.style.transform = strip.style.transformOrigin = ''
      return
    }
    from ??= strip.scrollLeft
    const { x, y, clear, home } = strip.dataset
    strip.scrollLeft = blend(from, Math.max(0, home - strip.clientWidth / 2), clamp(zoom * 5))
    const originX = x - strip.scrollLeft
    const width = document.documentElement.clientWidth
    // big enough that the black spot reaches the corners of the screen
    const most = Math.hypot(width, innerHeight) / 2 / clear * 1.15
    const centre = gsap.parseEase('sine.inOut')(clamp(zoom * 1.5))
    const dx = (width / 2 - strip.offsetLeft - originX) * centre
    const dy = (innerHeight / 2 - top - strip.offsetTop - y) * centre
    strip.style.transformOrigin = `${originX}px ${y}px`
    // 2D only, so the lines and text are redrawn at each size rather than stretched
    strip.style.transform = `translate(${dx}px, ${dy}px) scale(${most ** zoom})`
  }

  pin.classList.add('on')
  const trigger = ScrollTrigger.create({
    trigger: hero,
    pin: hero,
    pinSpacer: pin,
    pinSpacing: false,
    // a hero taller than the screen scrolls to its end before it is held
    start: () => (hero.offsetHeight > innerHeight ? 'bottom bottom' : 'top top'),
    endTrigger: week,
    end: 'top top',
    scrub: true,
    onRefresh: (self) => {
      top = Math.min(0, innerHeight - hero.offsetHeight)
      apply(self.progress)
    },
    onUpdate: (self) => apply(self.progress),
  })
  ScrollTrigger.refresh()

  // Keyboard focus never lands on something faded out: go straight to the finished state.
  const keyboard = (el) => el.matches(':focus-visible')
  const toWeek = (e) => {
    if (!keyboard(e.target) || trigger.progress === 1) return
    scrollTo(0, trigger.end)
    e.target.scrollIntoView({ block: 'nearest' })
  }
  const toTop = (e) => { if (keyboard(e.target) && trigger.progress > 0) scrollTo(0, 0) }
  week.addEventListener('focusin', toWeek)
  hero.addEventListener('focusin', toTop)

  return () => {
    week.removeEventListener('focusin', toWeek)
    hero.removeEventListener('focusin', toTop)
    trigger.kill()
    apply(0)
    for (const el of [intro, nav, week]) el.style.opacity = ''
    week.style.transform = week.style.pointerEvents = ''
    pin.classList.remove('on')
  }
}

// `loaded` changes when saved progress arrives, which can change the height of the hero.
export function useCamera(loaded) {
  const pin = useRef(null)
  const week = useRef(null)

  useLayoutEffect(() => {
    const mm = gsap.matchMedia()
    try {
      mm.add(MOTION, () => station(pin.current, pin.current.firstElementChild, week.current))
    } catch (e) {
      // the page without the scene beats no page
      mm.revert()
      pin.current.classList.remove('on')
      console.error(e)
    }
    return () => mm.revert()
  }, [])

  useEffect(() => { document.fonts.ready.then(() => ScrollTrigger.refresh()) }, [loaded])

  return { pin, week }
}
