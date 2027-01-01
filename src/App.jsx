import { useEffect, useRef, useState } from 'react'
import { WEEKS, LINES, PHASES, START, addDays, daysBetween, format, localISO, weekOn } from './plan.js'
import { HeroMap, FullMap, TallMap } from './RouteMap.jsx'
import WeekTasks from './WeekTasks.jsx'
import Consistency from './Consistency.jsx'

// shortcut: progress lives in this browser only, until the login and database step replaces load and save
const KEY = 'tracker-v1'
function load() {
  try {
    return { done: {}, log: {}, ...JSON.parse(localStorage.getItem(KEY)) }
  } catch {
    return { done: {}, log: {} }
  }
}
function save(data) {
  try {
    localStorage.setItem(KEY, JSON.stringify(data))
  } catch {
    // Private windows can refuse storage. The page still works for this visit.
  }
}

const range = (w) => `${format(w.start, { day: 'numeric', month: 'long' })} to ${format(addDays(w.start, 6), { day: 'numeric', month: 'long' })}`

function status(current, today) {
  if (current === 0) {
    const days = daysBetween(today, START)
    return `Departs Monday 1 February, ${days === 1 ? 'tomorrow' : `in ${days} days`}.`
  }
  if (current > WEEKS.length) return 'The line is complete. All 39 weeks are behind the train.'
  return `Now at week ${current} of 39, in ${PHASES[WEEKS[current - 1].phase - 1]}.`
}

export default function App() {
  const [data, setData] = useState(load)
  const [open, setOpen] = useState(null)
  const dialog = useRef(null)
  const today = localISO()
  const current = weekOn(today)
  const week = WEEKS[Math.min(Math.max(current, 1), 39) - 1]
  const opened = open && WEEKS[open - 1]

  useEffect(() => save(data), [data])
  useEffect(() => { if (open) dialog.current.showModal() }, [open])

  const toggle = (key) => setData((d) => ({ ...d, done: { ...d.done, [key]: !d.done[key] } }))
  const logDay = (day, entry) => setData((d) => ({ ...d, log: { ...d.log, [day]: entry } }))

  return (
    <>
      <header className="hero">
        <nav className="wrap" aria-label="Sections">
          <a className="brand" href="#top">Tracker</a>
          <a href="#week">{current ? 'This week' : 'First week'}</a>
          <a href="#consistency">Consistency</a>
          <a href="#map">Full map</a>
        </nav>
        <div className="wrap intro" id="top">
          <div>
            <h1>39 weeks to software engineer</h1>
            <p>{status(current, today)}</p>
          </div>
          <ul className="legend">
            {LINES.map((l) => (
              <li key={l.id} className={l.id}>
                <i aria-hidden="true">{l.letter}</i>{l.name}
                <span>{WEEKS.filter((w) => data.done[`${w.week}-${l.id}`]).length}/39</span>
              </li>
            ))}
          </ul>
        </div>
        <HeroMap current={current} done={data.done} />
      </header>

      <main>
        <section id="week" className="wrap">
          <div className="section-head">
            <h2>{current ? 'This week' : 'First week'}</h2>
            <p>Week {week.week}, {range(week)}</p>
          </div>
          <WeekTasks week={week} done={data.done} onToggle={toggle} />
        </section>

        <Consistency log={data.log} today={today} onLog={logDay} />

        <section id="map" className="wrap">
          <div className="section-head">
            <h2>Full map</h2>
            <p>Pick a station to see its tasks and links.</p>
          </div>
          <div className="map-key">
            <ul className="legend">
              {LINES.map((l) => (
                <li key={l.id} className={l.id}><i aria-hidden="true">{l.letter}</i>{l.short}</li>
              ))}
            </ul>
            <p>Each stop is a week. Lines meet at milestones.</p>
          </div>
          <FullMap current={current} done={data.done} onOpen={setOpen} />
          <TallMap current={current} done={data.done} onOpen={setOpen} />
        </section>
      </main>

      <footer className="wrap">Progress is saved in this browser only, for now.</footer>

      <dialog ref={dialog} aria-labelledby="opened" onClose={() => setOpen(null)}
        onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}>
        {opened && (
          <div>
            <h2 id="opened">Week {opened.week}</h2>
            <p>{range(opened)}, {PHASES[opened.phase - 1]}</p>
            <WeekTasks week={opened} done={data.done} onToggle={toggle} />
            <button className="button" onClick={() => dialog.current.close()}>Close</button>
          </div>
        )}
      </dialog>
    </>
  )
}
