import { useLayoutEffect, useRef } from 'react'
import { WEEKS, LINES, PHASES, INTERCHANGES } from './plan.js'
import { MOTION, gsap, useScrollTrain } from './motion.js'

// Joins two points the metro way: straight, 45 degrees, straight.
function step([x1, y1], [x2, y2]) {
  const dir = Math.sign(x2 - x1)
  const run = (Math.abs(x2 - x1) - Math.abs(y2 - y1)) / 2
  return `L${x1 + dir * run} ${y1} L${x2 - dir * run} ${y2} L${x2} ${y2} `
}

function Track({ d, id }) {
  return (
    <g className={`track ${id}`}>
      <path className="glow" d={d} pathLength="1" />
      <path className="core" d={d} pathLength="1" />
    </g>
  )
}

// A finished station on the full map has a halo that lights as the train reaches it.
function Station({ line, done, cx, cy, r }) {
  return (
    <>
      {done && <circle className={`halo ${line}`} cx={cx} cy={cy} r={r * 2} />}
      <circle className={`dot ${line} ${done ? 'done' : ''}`} cx={cx} cy={cy} r={r} />
    </>
  )
}

/* ---------- Hero: a close-up of the route around the current week ---------- */

const COL = 196
const X0 = 360
const MID = 178
const stripX = (w) => X0 + (w - 1) * COL
const stripY = (w, lane) => MID + lane * (w === 0 || INTERCHANGES[w] ? 24 : 116)
const STRIP_WIDTH = stripX(39) + 420

function stripPath(lane) {
  let d = `M${stripX(0)} ${stripY(0, lane)} `
  for (let w = 1; w <= 39; w++) d += step([stripX(w - 1), stripY(w - 1, lane)], [stripX(w), stripY(w, lane)])
  return d
}

export function HeroMap({ current, done }) {
  const scroller = useRef(null)
  const stop = Math.min(current, 39)
  const trainX = stripX(stop)

  useLayoutEffect(() => {
    const el = scroller.current
    el.scrollLeft = trainX - el.clientWidth * 0.3
    // The lines draw across the visible part only, not the full 7,000px.
    el.style.setProperty('--draw-from', 1 - el.scrollLeft / STRIP_WIDTH)
    el.style.setProperty('--draw-to', Math.max(0, 1 - (el.scrollLeft + el.clientWidth * 1.3) / STRIP_WIDTH))
  }, [trainX])

  // On load the lines draw in, then the train glides to the current week.
  useLayoutEffect(() => {
    const el = scroller.current
    const mm = gsap.matchMedia()
    mm.add(MOTION, () => {
      const from = +el.style.getPropertyValue('--draw-from')
      const to = +el.style.getPropertyValue('--draw-to')
      const tl = gsap.timeline()
      el.querySelectorAll('.track').forEach((track, i) => {
        tl.fromTo(track.children, { strokeDasharray: '1 1', strokeDashoffset: from },
          // autoRound would snap these 0-to-1 offsets to whole numbers.
          { strokeDashoffset: to, duration: 1.2, ease: 'power2.inOut', autoRound: false }, i * 0.12)
      })
      tl.from(el.querySelectorAll('.stations, .labels'), { opacity: 0, duration: 0.5 }, 0.7)
        .set(el.querySelectorAll('.track path'), { clearProps: 'strokeDasharray,strokeDashoffset' })
        .from(el.querySelector('.train'), { x: -900, duration: 1.4, ease: 'expo.out' }, '<')
    }, el)
    return () => mm.revert()
  }, [])

  return (
    <div className="strip" ref={scroller} tabIndex={0} role="region" aria-label="Route close-up, scrolls sideways">
      <div className="strip-inner" style={{ width: STRIP_WIDTH }}>
        <svg width={STRIP_WIDTH} height="430" aria-hidden="true">
          {LINES.map((l) => <Track key={l.id} id={l.id} d={stripPath(l.lane)} />)}
          <g className="stations">
            <rect className="capsule" x={stripX(0) - 13} y={MID - 39} width="26" height="78" rx="13" />
            {WEEKS.map(({ week }) => (
              <g key={week}>
                {INTERCHANGES[week] && <rect className="capsule" x={stripX(week) - 13} y={MID - 39} width="26" height="78" rx="13" />}
                {LINES.map((l) => (
                  <circle key={l.id} className={`dot ${l.id} ${done[`${week}-${l.id}`] ? 'done' : ''}`}
                    cx={stripX(week)} cy={stripY(week, l.lane)} r={INTERCHANGES[week] ? 5 : 9} />
                ))}
              </g>
            ))}
          </g>
          <g transform={`translate(${trainX - 20} ${MID})`}>
            <g className="train">
              <path className="beam" d="M0 -7 L120 -30 V30 L0 7 Z" />
              {[-122, -80, -38].map((x) => (
                <g key={x}>
                  <rect x={x} y="-12" width="38" height="24" rx={x === -38 ? 9 : 4} />
                  <path className="window" d={`M${x + 7} -5 h20 M${x + 7} 5 h20`} />
                </g>
              ))}
            </g>
          </g>
          <linearGradient id="beam"><stop stopColor="#fff" stopOpacity=".5" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></linearGradient>
        </svg>
        <div className="labels">
          <p className="stop interchange" style={{ left: stripX(0), top: MID + 52 }}><b>January</b>Exams</p>
          {WEEKS.map((w) => INTERCHANGES[w.week] ? (
            <p key={w.week} className="stop interchange" style={{ left: stripX(w.week), top: MID + 52 }}>
              <b>{INTERCHANGES[w.week]}</b>
              {LINES.map((l) => <span key={l.id}>{w[l.id].task}</span>)}
            </p>
          ) : LINES.map((l) => (
            <p key={w.week + l.id} className={`stop ${w.week === current ? 'here' : ''}`}
              style={{ left: stripX(w.week), top: stripY(w.week, l.lane) + 20 }}>{w[l.id].task}</p>
          )))}
        </div>
      </div>
    </div>
  )
}

/* ---------- Full map: all 39 weeks on three rows, each row ending on a phase ---------- */

const C = 68
const LEFT = 48
const RIGHT = LEFT + 15 * C
const ROW_Y = [176, 466, 772]
const SPREAD = 28
const PINCH = 10
const GAP = 38 // straight run between the last station of a row and its bend
const BEND = 46

function place(w) {
  if (w <= 16) return { x: LEFT + (w - 1) * C, y: ROW_Y[0], dir: 1 }
  if (w <= 29) return { x: RIGHT - (w - 17) * C, y: ROW_Y[1], dir: -1 }
  return { x: RIGHT - 12 * C + (w - 30) * C, y: ROW_Y[2], dir: 1 }
}
// Lanes swap sides on the row that runs right to left, as they would after a real U-turn.
const shift = (w, lane) => place(w).dir * lane * (INTERCHANGES[w] ? PINCH : SPREAD)
const at = (w, lane) => [place(w).x, place(w).y + shift(w, lane)]

function mapPath(lane) {
  let d = `M${at(1, lane).join(' ')} `
  for (let w = 1; w < 39; w++) {
    const a = place(w)
    const b = place(w + 1)
    if (a.y === b.y) {
      d += step(at(w, lane), at(w + 1, lane))
      continue
    }
    const s = a.dir * lane * SPREAD
    const r = BEND - s
    const bendX = a.x + a.dir * GAP
    const sweep = a.dir > 0 ? 1 : 0
    d += step(at(w, lane), [bendX, a.y + s])
    d += `A${r} ${r} 0 0 ${sweep} ${bendX + a.dir * r} ${a.y + BEND} V${b.y - BEND} `
    d += `A${r} ${r} 0 0 ${sweep} ${bendX} ${b.y - s} L${b.x} ${b.y - s} `
  }
  return d
}

// From the design phases on, DSA is steady practice, so the other line says more about the week.
const topic = (w) => (w.phase < 4 ? w.dsa.task : w.cs.task)

// One short car: a longer train would cut across the bends.
// The outer group is only moved by translate, so the scroll animation can take it over.
function MapTrain({ x, y, angle = 0 }) {
  return (
    <g className="map-train" transform={`translate(${x} ${y})`} aria-hidden="true">
      <g transform={`rotate(${angle})`}>
        <rect x="-17" y="-9" width="34" height="18" rx="7" />
        <path d="M-9 0h18" />
      </g>
    </g>
  )
}

const FULL_PATH = mapPath(0)
const FULL_STOPS = WEEKS.map((w) => at(w.week, 0))
const stopFor = (current) => Math.min(Math.max(current, 1), 39)

export function FullMap({ current, done, onOpen }) {
  const svg = useRef(null)
  useScrollTrain(svg, '(min-width: 961px)', FULL_PATH, FULL_STOPS, 'top 60%')
  const here = place(stopFor(current))
  return (
    <svg ref={svg} className="full-map" viewBox="0 0 1200 866" role="group" aria-label="All 39 weeks">
      {LINES.map((l) => <Track key={l.id} id={l.id} d={mapPath(l.lane)} />)}
      {PHASES.map((name, i) => {
        const xs = WEEKS.filter((w) => w.phase === i + 1).map((w) => place(w.week))
        const from = Math.min(...xs.map((p) => p.x)) - 14
        const to = Math.max(...xs.map((p) => p.x)) + 14
        const y = xs[0].y + 66
        return (
          <g key={name} className="phase">
            <path d={`M${from} ${y}H${to}`} />
            <text x={from} y={y + 22}>{name}</text>
          </g>
        )
      })}
      {WEEKS.map((w) => {
        const { x, y, dir } = place(w.week)
        const name = INTERCHANGES[w.week]
        const open = () => onOpen(w.week)
        return (
          <g key={w.week} data-week className={`week ${w.week === current ? 'here' : ''}`} role="button" tabIndex={0}
            aria-label={`Week ${w.week}, ${topic(w)}${name ? `, ${name}` : ''}`}
            onClick={open} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), open())}>
            <rect className="hit" x={x - C / 2 + 2} y={y - 50} width={C - 4} height="104" rx="10" />
            {name && <rect className="capsule" x={x - 9} y={y - 20} width="18" height="40" rx="9" />}
            {LINES.map((l) => (
              <Station key={l.id} line={l.id} done={done[`${w.week}-${l.id}`]}
                cx={x} cy={at(w.week, l.lane)[1]} r={name ? 3.5 : 6} />
            ))}
            {name && <text className="name" x={x} y={y + 49} textAnchor="middle">{name}</text>}
            <text className="topic" transform={`translate(${x - dir * 2} ${y - 46}) rotate(${-36 * dir})`}
              textAnchor={dir > 0 ? 'start' : 'end'}>
              {dir > 0 && <tspan className="num">{w.week}{'  '}</tspan>}
              {topic(w)}
              {dir < 0 && <tspan className="num">{'  '}{w.week}</tspan>}
            </text>
          </g>
        )
      })}
      <MapTrain x={here.x} y={here.y} />
    </svg>
  )
}

/* ---------- Phones get the same route running downwards ---------- */

const ROW = 64
const tallX = (w, lane) => 46 + lane * (INTERCHANGES[w] ? 9 : 26)
const tallY = (w) => (w - 0.5) * ROW

function tallPath(lane) {
  let d = `M${tallX(1, lane)} ${tallY(1)} `
  for (let w = 1; w < 39; w++) {
    const [x1, x2] = [tallX(w, lane), tallX(w + 1, lane)]
    const run = (ROW - Math.abs(x2 - x1)) / 2
    d += `V${tallY(w) + run} L${x2} ${tallY(w + 1) - run} V${tallY(w + 1)} `
  }
  return d
}

const TALL_PATH = tallPath(0)
const TALL_STOPS = WEEKS.map((w) => [tallX(w.week, 0), tallY(w.week)])

export function TallMap({ current, done, onOpen }) {
  const svg = useRef(null)
  useScrollTrain(svg, '(max-width: 960px)', TALL_PATH, TALL_STOPS, 'top 60%')
  return (
    <div className="tall-map">
      <svg ref={svg} width="92" height={39 * ROW} aria-hidden="true">
        {LINES.map((l) => <Track key={l.id} id={l.id} d={tallPath(l.lane)} />)}
        {WEEKS.map(({ week }) => (
          <g key={week} data-week>
            {INTERCHANGES[week] && <rect className="capsule" x="26" y={tallY(week) - 9} width="40" height="18" rx="9" />}
            {LINES.map((l) => (
              <Station key={l.id} line={l.id} done={done[`${week}-${l.id}`]}
                cx={tallX(week, l.lane)} cy={tallY(week)} r={INTERCHANGES[week] ? 3.5 : 6} />
            ))}
          </g>
        ))}
        <MapTrain x={46} y={tallY(stopFor(current))} angle={90} />
      </svg>
      <ol>
        {WEEKS.map((w, i) => (
          <li key={w.week}>
            <button className={w.week === current ? 'here' : ''} onClick={() => onOpen(w.week)}>
              <span className="num">{w.week}</span>
              <span>
                {topic(w)}
                {INTERCHANGES[w.week] ? <b>{INTERCHANGES[w.week]}</b>
                  : w.phase !== WEEKS[i - 1]?.phase && <small>{PHASES[w.phase - 1]} starts</small>}
              </span>
            </button>
          </li>
        ))}
      </ol>
    </div>
  )
}
