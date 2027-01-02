import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { WEEKS, LINES, PHASES, START, daysBetween, localISO, weekOn, weekRange } from './plan.js'
import { HeroMap, FullMap, TallMap } from './RouteMap.jsx'
import WeekTasks from './WeekTasks.jsx'
import Consistency from './Consistency.jsx'
import Problem from './Problem.jsx'
import SignIn from './SignIn.jsx'
import RideHud from './RideHud.jsx'
import { useRide } from './ride.js'
import { localStore, remoteStore, tracker } from './data.js'

const url = import.meta.env.VITE_SUPABASE_URL
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY
// Without both variables the site saves in this browser. The library is only downloaded when they are set.
const progress = tracker(url && anonKey
  ? remoteStore(import('@supabase/supabase-js').then(({ createClient }) => createClient(url, anonKey, {
    // a save that hangs would hold up every save behind it
    global: { fetch: (input, init) => fetch(input, { ...init, signal: AbortSignal.timeout(15000) }) },
  })))
  : localStore(() => localStorage))
progress.start()

function status(current, today) {
  if (current === 0) {
    const days = daysBetween(today, START)
    return `Departs Monday 1 February, ${days === 1 ? 'tomorrow' : `in ${days} days`}.`
  }
  if (current > WEEKS.length) return 'The line is complete. All 39 weeks are behind the train.'
  return `Now at week ${current} of 39, in ${PHASES[WEEKS[current - 1].phase - 1]}.`
}

export default function App() {
  const data = useSyncExternalStore(progress.subscribe, progress.get)
  const { canEdit } = data
  const [open, setOpen] = useState(null)
  const dialog = useRef(null)
  const today = localISO()
  const current = weekOn(today)
  const week = WEEKS[Math.min(Math.max(current, 1), 39) - 1]
  const opened = open && WEEKS[open - 1]

  useEffect(() => { if (open) dialog.current.showModal() }, [open])

  // stays on the page after the error message is dismissed
  const saveState = { loading: 'Loading progress.', failed: "Progress couldn't be loaded." }[data.status]
  const ride = useRide(data.status)

  return (
    <>
      <header className="hero">
        <nav className="wrap" aria-label="Sections">
          <a className="brand" href="#top">All In</a>
          <a href="#week">{current ? 'This week' : 'First week'}</a>
          <a href="#map">Full map</a>
          <a href="#consistency">Consistency</a>
        </nav>
        <div className="wrap intro" id="top">
          <div>
            <h1>39 weeks to software engineer</h1>
            <p>{status(current, today)}</p>
            <p role="status">{saveState}</p>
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
            <p>Week {week.week}, {weekRange(week)}</p>
          </div>
          {progress.remote && !canEdit && <p className="quiet">Only the owner can tick these off.</p>}
          <WeekTasks week={week} done={data.done} canEdit={canEdit} onToggle={progress.toggle} />
        </section>

        {/* tall while riding, so the map inside can stay on screen. #map is where a link lands: the whole map. */}
        <div className="ride" ref={ride.root}>
          <span id="map" />
          <section className="wrap">
            <div className="map-head">
            <div className="section-head">
              <h2 tabIndex={-1}>Full map</h2>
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
            </div>
            <RideHud show={ride.show} />
            <FullMap current={current} done={data.done} onOpen={setOpen} />
            <TallMap current={current} done={data.done} onOpen={setOpen} />
          </section>
        </div>

        <Consistency log={data.log} exams={data.exams} today={today} canEdit={canEdit} isPublic={progress.remote} onLog={progress.saveDay}
          onAddExam={progress.addExam} onRemoveExam={progress.removeExam} />
      </main>

      <footer className="wrap">
        {progress.remote
          ? <>Anyone can see this progress. Only the owner can change it. <SignIn signedIn={data.signedIn} onSignIn={progress.signIn} onSignOut={progress.signOut} /></>
          : 'Progress is saved in this browser only.'}
      </footer>
      {!open && <Problem message={data.error} onDismiss={progress.dismiss} />}

      <dialog ref={dialog} aria-labelledby="opened" onClose={() => setOpen(null)}
        onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}>
        {opened && (
          <div>
            <h2 id="opened">Week {opened.week}</h2>
            <p>{weekRange(opened)}, {PHASES[opened.phase - 1]}</p>
            <WeekTasks week={opened} done={data.done} canEdit={canEdit} onToggle={progress.toggle} />
            <Problem message={data.error} onDismiss={progress.dismiss} />
            <button className="button" onClick={() => dialog.current.close()}>Close</button>
          </div>
        )}
      </dialog>
    </>
  )
}
