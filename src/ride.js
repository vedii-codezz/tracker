import { useEffect, useLayoutEffect, useRef } from 'react'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { MOTION, gsap, measure } from './motion.js'
import { WEEKS, INTERCHANGES, pace } from './plan.js'
import { RIDE, TALL } from './RouteMap.jsx'

gsap.registerPlugin(ScrollTrigger)
// a phone's address bar sliding away must not re-measure the page mid-scroll
ScrollTrigger.config({ ignoreMobileResize: true })

const DESKTOP = `(min-width: 961px) and (min-height: 560px) and ${MOTION}`
const PHONE = `(max-width: 960px) and ${MOTION}`

// Shares of the pinned scroll: ride the line, pull back, then hold on the whole map.
const RIDE_END = 0.8
const PULL_END = 0.92

const clamp = gsap.utils.clamp
const unit = clamp(0, 1)
const mix = (a, b, t) => a + (b - a) * t
const smooth = gsap.parseEase('sine.inOut')

// Calls `done` when one of `links` is used, or the page opens at the map.
function onJumps(links, done) {
  const click = (e) => { if (e.target.closest?.(links)) requestAnimationFrame(done) }
  document.addEventListener('click', click)
  let timer
  if (location.hash === '#map') {
    const arrive = () => { timer = setTimeout(() => { document.getElementById('map').scrollIntoView(); done() }) }
    if (document.readyState === 'complete') arrive()
    else addEventListener('load', arrive, { once: true })
  }
  return () => { clearTimeout(timer); document.removeEventListener('click', click) }
}

/* Desktop: the map holds still on screen while the camera follows the DSA line, then pulls back. */
function desktop(root, show) {
  const stage = root.querySelector('section')
  const svg = stage.querySelector('.full-map')
  const head = stage.querySelector('.map-head')
  const skip = stage.querySelector('.ride-skip')
  const viewBox = svg.getAttribute('viewBox')
  const { path, at: stops } = measure(RIDE.d, RIDE.stops)
  const first = stops[0]
  const last = stops.at(-1)
  const milestones = Object.keys(INTERCHANGES).map((w) => stops[w - 1])

  let width, height, near, base, bends, whole, speed, was, grown, sliding
  const at = { p: 0 }

  // How far into a bend the camera is: 0 on the straights, 1 while it is going round.
  const turning = (l, { week }) => {
    const u = (l - stops[week - 1]) / (stops[week] - stops[week - 1])
    return smooth(unit(Math.min(u, 1 - u) / 0.3))
  }
  // In a bend the next station is a whole row away, so the view widens to hold both rows.
  const viewWidth = (l) => bends.reduce((w, bend) => mix(w, bend.w, turning(l, bend)), base)

  function view(l) {
    const p = path.getPointAtLength(l)
    const w = viewWidth(l)
    const h = w * height / width
    // Held back from the ends of the rows, so half the screen is never past the last station.
    const row = p.y < 300 ? 0 : p.y < 600 ? 1 : 2
    let x = clamp([RIDE.left + 0.2 * base, 250, 250][row], [RIDE.right, RIDE.right, RIDE.end - 0.15 * base][row], p.x)
    // the track sits a little above the middle, clear of the panel
    let y = p.y + 0.05 * h
    for (const bend of bends) {
      const b = turning(l, bend)
      x = mix(x, bend.x + (p.x - bend.x) * 0.3, b)
      y = mix(y, bend.y + (p.y - bend.y) * 0.3, b)
    }
    return { x, y, w }
  }

  // While riding, the map is drawn once at close-up size, then slid and shrunk, which costs next to
  // nothing per frame. Pulling back shrinks it far more, so there it is redrawn, to stay sharp.
  function aim(x, y, w, slide) {
    if (slide !== sliding) {
      sliding = slide
      const scale = width / base
      Object.assign(svg.style, slide
        ? { width: `${1280 * scale}px`, height: `${866 * scale}px`, overflow: 'visible', transformOrigin: '0 0', willChange: 'transform' }
        : { width: '', height: '', overflow: '', transformOrigin: '', willChange: '', transform: '' })
      if (slide) svg.setAttribute('viewBox', viewBox)
    }
    if (!slide) {
      svg.setAttribute('viewBox', `${x - w / 2} ${y - w * height / width / 2} ${w} ${w * height / width}`)
      return
    }
    // whole device pixels, so text is not smeared between two of them
    const snap = (v) => Math.round(v * devicePixelRatio) / devicePixelRatio
    const scale = width / w
    svg.style.transform = `translate(${snap(width / 2 - (x + 60) * scale)}px, ${snap(height / 2 - y * scale)}px) scale(${base / w})`
  }

  function apply() {
    const p = at.p
    const pulled = smooth(unit((p - RIDE_END) / (PULL_END - RIDE_END)))
    const l = speed.at(unit(p / RIDE_END))
    let { x, y, w } = view(l)
    if (pulled) {
      // the width changes by equal ratios, and the centre moves with it, so nothing swings
      const to = w * (whole.w / w) ** pulled
      const t = (to - w) / (whole.w - w)
      x = mix(x, whole.x, t)
      y = mix(y, whole.y, t)
      w = to
    }
    aim(x, y, w, pulled < 1)
    // labels shrink less than the map does when the view widens, so they stay readable in a bend
    // in steps, as each change lays the text out again
    const grow = Math.round((viewWidth(l) / base) ** 0.4 * 5) / 5
    if (grow !== grown) stage.style.setProperty('--grow', grown = grow)

    // in steps too: each one restyles the whole map
    const k = Math.round((1 - pulled) * 12) / 12
    if (k !== was) {
      was = k
      stage.style.setProperty('--k', k)
      stage.style.setProperty('--ride-in', unit((k - 0.5) * 2))
      stage.style.setProperty('--map-in', unit((0.4 - k) / 0.4))
      // last, once the map has shrunk out from under the heading
      stage.style.setProperty('--head-in', unit((0.05 - k) / 0.05))
      stage.classList.toggle('pulled', k < 0.5)
    }

    let n = 0
    while (n < stops.length - 1 && l > (stops[n] + stops[n + 1]) / 2) n++
    if (n + 1 !== near) {
      near = n + 1
      for (const el of svg.querySelectorAll('[data-near]')) el.removeAttribute('data-near')
      for (const el of svg.querySelectorAll(`[data-week-at="${near}"]`)) el.setAttribute('data-near', '')
      show.current(near)
    }
  }

  function measureStage() {
    width = stage.clientWidth
    height = stage.clientHeight
    // about four and a half stations across, and never less than 190 units high
    base = Math.max(300, 190 * width / height)
    // each bend: both rows with their labels, under the phase name
    bends = [{ week: 16, x: RIDE.right - 80 }, { week: 29, x: 330 }].map(({ week, x }, i) => {
      const from = RIDE.rows[i] - 80
      const to = RIDE.rows[i + 1] + 45
      const h = (to - from) / (0.98 - 80 / height)
      return { week, x, y: to + 0.02 * h - h / 2, w: Math.max(base, h * width / height) }
    })
    const top = head.offsetHeight
    const scale = Math.min((width - 48) / 1280, (height - top - 24) / 876)
    whole = { x: 580, y: -10 - (top + (height - top - 24 - 876 * scale) / 2) / scale + height / scale / 2, w: width / scale }
    speed = pace(first, last, viewWidth, milestones)
    // one screen pixel, in map units, at the close-up
    stage.style.setProperty('--u', base / width)
    // smaller on a short or narrow window
    stage.style.setProperty('--label', clamp(16, 23, Math.min(width / 62, height / 39)))
    near = was = grown = sliding = undefined
  }

  root.classList.add('on')
  stage.classList.add('riding')
  measureStage()

  const run = gsap.fromTo(at, { p: 0 }, {
    p: 1,
    ease: 'none',
    onUpdate: apply,
    scrollTrigger: {
      trigger: root,
      start: 'top top',
      end: 'bottom bottom',
      scrub: 0.4,
      onRefreshInit: measureStage,
      onRefresh: () => apply(),
    },
  })
  const trigger = run.scrollTrigger
  apply()

  // Arrive without watching the camera catch up.
  function finish() {
    ScrollTrigger.update()
    trigger.getTween()?.progress(1)
    run.progress(trigger.progress)
    apply()
  }
  const jump = (y) => {
    // 'instant', so that nothing can turn this into a ride
    scrollTo({ top: y, behavior: 'instant' })
    finish()
  }
  const yAt = (p) => trigger.start + p * (trigger.end - trigger.start)

  const skipped = () => {
    jump(trigger.end)
    head.querySelector('h2').focus({ preventScroll: true })
  }
  skip.addEventListener('click', skipped)

  // A station focused from the keyboard is brought into view.
  let opened
  const open = (e) => { if (e.type === 'click' || e.key === 'Enter' || e.key === ' ') opened = e.target.closest('.week') }
  const focus = (e) => {
    const week = e.target.closest('.week')
    // closing the dialog gives the station its focus back, which must not move the camera
    if (week === opened) { opened = null; return }
    if (!week || !week.matches(':focus-visible')) return
    // read before the browser's own scrolling to the focused station has been noticed
    const before = trigger.progress
    const n = +week.dataset.weekAt
    requestAnimationFrame(() => jump(before >= PULL_END - 0.01 ? trigger.end : yAt(speed.of(stops[n - 1]) * RIDE_END)))
  }
  svg.addEventListener('focusin', focus)
  svg.addEventListener('click', open)
  svg.addEventListener('keydown', open)
  // every nav link, so the map is never left catching up behind a jump
  const unjump = onJumps('nav a', finish)

  return () => {
    unjump()
    skip.removeEventListener('click', skipped)
    svg.removeEventListener('focusin', focus)
    svg.removeEventListener('click', open)
    svg.removeEventListener('keydown', open)
    trigger.kill()
    run.kill()
    root.classList.remove('on')
    stage.classList.remove('riding', 'pulled')
    stage.removeAttribute('style')
    svg.removeAttribute('style')
    svg.setAttribute('viewBox', viewBox)
  }
}

/* Phone: no pin. The lines are uncovered from the top, and each week brightens as they reach it. */
function phone(root) {
  const map = root.querySelector('.tall-map')
  const cover = map.querySelector('#drawn rect')
  const full = cover.getAttribute('height')
  const weeks = WEEKS.map(({ week }) => map.querySelectorAll(`[data-week-at="${week}"]`))
  let finished = false

  function draw() {
    // how far down the drawing the lines have got: a little below the middle of the screen
    const y = finished ? Infinity : innerHeight * 0.65 - map.getBoundingClientRect().top - TALL.above
    cover.setAttribute('height', clamp(0, +full, y + TALL.above))
    weeks.forEach((els, i) => {
      const ahead = (i + 0.5) * TALL.row > y
      for (const el of els) el.toggleAttribute('data-ahead', ahead)
    })
  }

  const trigger = ScrollTrigger.create({ trigger: map, start: 'top bottom', end: 'bottom top', onUpdate: draw, onRefresh: draw })
  draw()
  const unjump = onJumps('nav a[href="#map"], nav a[href="#consistency"]', () => { finished = true; draw() })

  return () => {
    unjump()
    trigger.kill()
    finished = true
    draw()
  }
}

// `loaded` changes when saved progress arrives, which can change heights above the map.
export function useRide(loaded) {
  const root = useRef(null)
  const show = useRef(() => {})

  useLayoutEffect(() => {
    const mm = gsap.matchMedia()
    // the page without the ride beats no page
    const safely = (setUp) => () => {
      try {
        return setUp(root.current, show)
      } catch (e) {
        root.current.classList.remove('on')
        root.current.querySelector('section').classList.remove('riding')
        console.error(e)
      }
    }
    mm.add(DESKTOP, safely(desktop))
    mm.add(PHONE, safely(phone))
    return () => mm.revert()
  }, [])

  useEffect(() => { document.fonts.ready.then(() => ScrollTrigger.refresh()) }, [loaded])

  return { root, show }
}
