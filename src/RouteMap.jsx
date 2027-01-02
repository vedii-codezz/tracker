import { useLayoutEffect, useRef } from 'react'
import { WEEKS, LINES, PHASES, INTERCHANGES, reached } from './plan.js'
import { MOTION, gsap, useTrain } from './motion.js'

// How a week's ticks are read out, since the dots that show them are hidden from screen readers.
function ticked(done, week) {
  const n = LINES.filter((l) => done[`${week}-${l.id}`]).length
  return n ? `, ${n} of 3 ticked` : ''
}

// Joins two points the metro way: straight, 45 degrees, straight.
function step([x1, y1], [x2, y2]) {
  const dir = Math.sign(x2 - x1)
  const run = (Math.abs(x2 - x1) - Math.abs(y2 - y1)) / 2
  return `L${x1 + dir * run} ${y1} L${x2 - dir * run} ${y2} L${x2} ${y2} `
}

function Track({ d, id }) {
  return (
    <g className={`track ${id}`}>
      <path className="core" d={d} pathLength="1" />
    </g>
  )
}

// One per line, coloured to match, standing where that line's ticks have got to.
// Maps pass a slimmer width at milestones, where the lines run close together.
function Train({ line, d, stops, week, length, width }) {
  const ref = useRef(null)
  useTrain(ref, d, stops, week)
  return (
    <g ref={ref} className={`train ${line} ${width < 9 ? 'slim' : ''}`} data-week={week} aria-hidden="true">
      <rect x={-length / 2} y={-width / 2} width={length} height={width} rx={width * 0.4} />
      <path d={`M${-length * 0.24} 0h${length * 0.12}M${length * 0.12} 0h${length * 0.12}`} />
    </g>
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

const STRIP_LINES = LINES.map((l) => ({
  id: l.id,
  d: stripPath(l.lane),
  stops: [0, ...WEEKS.map((w) => w.week)].map((w) => [stripX(w), stripY(w, l.lane)]),
}))

export function HeroMap({ current, done }) {
  const scroller = useRef(null)
  const stop = Math.min(current, 39)
  const hereX = stripX(stop)
  // The strip opens on this week, so the lines are named there too. A milestone has no room
  // beside it, so its names go after the station before.
  const milestone = Boolean(INTERCHANGES[stop])

  useLayoutEffect(() => {
    const el = scroller.current
    // Mid-screen, so trains both behind and ahead of this week are in view.
    el.scrollLeft = hereX - el.clientWidth * 0.5
    // The lines draw across the visible part only, not the full 7,000px.
    el.style.setProperty('--draw-from', 1 - el.scrollLeft / STRIP_WIDTH)
    el.style.setProperty('--draw-to', Math.max(0, 1 - (el.scrollLeft + el.clientWidth * 1.3) / STRIP_WIDTH))
  }, [hereX])

  // On load the lines draw in.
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
      tl.from(el.querySelectorAll('.stations, .trains, .labels'), { opacity: 0, duration: 0.5 }, 0.7)
        .set(el.querySelectorAll('.track path'), { clearProps: 'strokeDasharray,strokeDashoffset' })
    }, el)
    return () => mm.revert()
  }, [])

  return (
    <div className="strip" ref={scroller} tabIndex={0} role="region" aria-label="Route close-up, scrolls sideways. The full map below lists every week.">
      <div className="strip-inner" style={{ width: STRIP_WIDTH }}>
        <svg width={STRIP_WIDTH} height="430" aria-hidden="true">
          {LINES.map((l) => <Track key={l.id} id={l.id} d={stripPath(l.lane)} />)}
          <g className="stations">
            {LINES.map((l) => <text key={l.id} className="line-name" x={stripX(0) - 24} y={stripY(0, l.lane) + 4.5} textAnchor="end">{l.short}</text>)}
            {stop >= 1 && LINES.map((l) => (
              <text key={l.id} className="line-name" textAnchor={milestone ? 'start' : 'end'}
                x={milestone ? stripX(stop - 1) + 22 : hereX - 24} y={stripY(milestone ? stop - 1 : stop, l.lane) - 9}>{l.short}</text>
            ))}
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
          <g className="trains">
            {STRIP_LINES.map((l) => <Train key={l.id} line={l.id} d={l.d} stops={l.stops} week={reached(done, l.id)} length={40} width={18} />)}
          </g>
        </svg>
        {/* a picture of the route: read out of context these are just a long list of topics */}
        <div className="labels" aria-hidden="true">
          {current >= 1 && current <= 39 && (
            <p className="this-week" style={{ left: hereX, top: stripY(current, -1) - 46 }}>This week</p>
          )}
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
const GAP = 72 // straight run between a row's end station and its bend, with room for the line names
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

// A topic broken over lines of about 18 letters, for the labels the ride shows.
function wrap(text) {
  const lines = ['']
  for (const word of text.split(' ')) {
    const line = lines.at(-1)
    if (line && line.length + word.length + 1 > 18) lines.push(word)
    else lines[lines.length - 1] = line ? `${line} ${word}` : word
  }
  return lines
}

// What the camera follows: the middle line, through every station.
export const RIDE = { d: mapPath(0), stops: WEEKS.map((w) => at(w.week, 0)), left: LEFT, right: RIGHT, end: place(39).x, rows: ROW_Y }

// A short run of track before week 1, where a train with nothing ticked waits.
const LEAD = 30
const FULL_LINES = LINES.map((l) => {
  const [x, y] = at(1, l.lane)
  return {
    id: l.id,
    d: `M${x - LEAD} ${y} L${mapPath(l.lane).slice(1)}`,
    stops: [[x - LEAD, y], ...WEEKS.map((w) => at(w.week, l.lane))],
  }
})

export function FullMap({ current, done, onOpen }) {
  return (
    <svg className="full-map" viewBox="-60 0 1280 866" role="group" aria-label="All 39 weeks">
      {FULL_LINES.map((l) => <Track key={l.id} id={l.id} d={l.d} />)}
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
          <g key={w.week} data-week-at={w.week} className={`week ${w.week === current ? 'here' : ''}`} role="button" tabIndex={0}
            aria-label={`Week ${w.week}, ${topic(w)}${name ? `, ${name}` : ''}${ticked(done, w.week)}`} aria-current={w.week === current || undefined}
            onClick={open} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), open())}>
            <rect className="hit" x={x - C / 2 + 2} y={y - 50} width={C - 4} height="104" rx="10" />
            {name && <rect className="capsule" x={x - 9} y={y - 20} width="18" height="40" rx="9" />}
            {LINES.map((l) => (
              <circle key={l.id} className={`dot ${l.id} ${done[`${w.week}-${l.id}`] ? 'done' : ''}`}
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
      {/* each row's line names: left of the start on the first, above the line after each bend */}
      {LINES.map((l) => (
        <g key={l.id} aria-hidden="true">
          <text className="line-name" x={LEFT - LEAD - 22} y={at(1, l.lane)[1] + 4.5} textAnchor="end">{l.short}</text>
          <text className="line-name" x={place(17).x + 20} y={at(17, l.lane)[1] - 8}>{l.short}</text>
          <text className="line-name" x={place(30).x - 20} y={at(30, l.lane)[1] - 8} textAnchor="end">{l.short}</text>
        </g>
      ))}
      {/* seen only close up, during the ride: the same words, set level above each station */}
      <g className="ride-labels" aria-hidden="true">
        {WEEKS.map((w) => {
          const { x, y } = place(w.week)
          const name = INTERCHANGES[w.week]
          const lines = wrap(`${w.week}  ${topic(w)}`)
          const rows = name ? [...lines, name] : lines
          return (
            <text key={w.week} data-week-at={w.week} y={y - SPREAD} textAnchor="middle">
              {rows.map((row, i) => (
                <tspan key={i} className={name && i === lines.length ? 'ride-name' : undefined} x={x}
                  dy={i ? '1.25em' : `${-1.25 * (rows.length - 1) - 0.9}em`}>{row}</tspan>
              ))}
            </text>
          )
        })}
        {LINES.map((l) => (
          <text key={l.id} className="ride-line" x={LEFT - LEAD - 12} y={at(1, l.lane)[1]} dy="0.35em" textAnchor="end">{l.short}</text>
        ))}
      </g>
      {FULL_LINES.map((l) => <Train key={l.id} line={l.id} d={l.d} stops={l.stops} week={reached(done, l.id)} length={34} width={INTERCHANGES[reached(done, l.id)] ? 10 : 16} />)}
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

const NAME_ROOM = 56 // matches --name-room
const TALL_LEAD = 11
const TALL_LINES = LINES.map((l) => ({
  id: l.id,
  d: `M${tallX(1, l.lane)} ${TALL_LEAD} L${tallPath(l.lane).slice(1)}`,
  stops: [[tallX(1, l.lane), TALL_LEAD], ...WEEKS.map((w) => [tallX(w.week, l.lane), tallY(w.week)])],
}))

// The drawing's row height and the room above week 1, which the phone's line drawing needs.
export const TALL = { row: ROW, above: NAME_ROOM }

export function TallMap({ current, done, onOpen }) {
  return (
    <div className="tall-map">
      <svg width="92" height={39 * ROW + NAME_ROOM} viewBox={`0 ${-NAME_ROOM} 92 ${39 * ROW + NAME_ROOM}`} aria-hidden="true">
        {/* the ride uncovers the lines by growing this from nothing */}
        <clipPath id="drawn"><rect x="0" y={-NAME_ROOM} width="92" height={39 * ROW + NAME_ROOM} /></clipPath>
        {LINES.map((l) => (
          <text key={l.id} className="line-name" transform={`translate(${tallX(1, l.lane) + 4.5} -4) rotate(-90)`}>{l.short}</text>
        ))}
        <g clipPath="url(#drawn)">{TALL_LINES.map((l) => <Track key={l.id} id={l.id} d={l.d} />)}</g>
        {WEEKS.map(({ week }) => (
          <g key={week} data-week-at={week}>
            {INTERCHANGES[week] && <rect className="capsule" x="26" y={tallY(week) - 9} width="40" height="18" rx="9" />}
            {LINES.map((l) => (
              <circle key={l.id} className={`dot ${l.id} ${done[`${week}-${l.id}`] ? 'done' : ''}`}
                cx={tallX(week, l.lane)} cy={tallY(week)} r={INTERCHANGES[week] ? 3.5 : 6} />
            ))}
          </g>
        ))}
        {TALL_LINES.map((l) => <Train key={l.id} line={l.id} d={l.d} stops={l.stops} week={reached(done, l.id)} length={22} width={INTERCHANGES[reached(done, l.id)] ? 8 : 17} />)}
      </svg>
      <ol>
        {WEEKS.map((w, i) => (
          <li key={w.week}>
            <button data-week-at={w.week} className={w.week === current ? 'here' : ''} aria-current={w.week === current || undefined} onClick={() => onOpen(w.week)}>
              <span className="num"><span className="sr-only">Week </span>{w.week}</span>
              <span>
                {topic(w)}
                {INTERCHANGES[w.week] ? <b>{INTERCHANGES[w.week]}</b>
                  : w.phase !== WEEKS[i - 1]?.phase && <small>{PHASES[w.phase - 1]} {w.phase === 6 ? 'start' : 'starts'}</small>}
                <span className="sr-only">{ticked(done, w.week)}</span>
              </span>
            </button>
          </li>
        ))}
      </ol>
    </div>
  )
}
