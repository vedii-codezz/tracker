import { useLayoutEffect, useRef, useState } from 'react'
import { DAYS, END, FIRST, addDays, daysBetween, format, isExam, level, streaks } from './plan.js'
import Exams from './Exams.jsx'
import { MOTION, gsap } from './motion.js'

const MONTHS = DAYS.filter((d) => d.endsWith('-01'))
const longDate = (d) => format(d, { weekday: 'long', day: 'numeric', month: 'long' })

function summary(entry) {
  if (!entry) return 'nothing logged'
  return `${entry.problems} ${entry.problems === 1 ? 'problem' : 'problems'}, ${entry.minutes} minutes`
}

export default function Consistency({ log, exams, today, canEdit, isPublic, onLog, onAddExam, onRemoveExam }) {
  const last = today > END ? END : today
  const [day, setDay] = useState(last)
  const scroller = useRef(null)
  const { current, max, active, free } = streaks(log, today, exams)
  const describe = (d) => `${summary(log[d])}${free.has(d) ? ', free rest day' : ''}${isExam(exams, d) ? ', exam day' : ''}`
  const entry = log[day]
  // What was typed but is not confirmed saved, by day, so a failed save never loses it.
  const drafts = useRef({})
  const typed = drafts.current[day] ?? entry

  // On a phone the grid is wider than the screen, so start it at today.
  useLayoutEffect(() => {
    const el = scroller.current
    el.scrollLeft = el.querySelector('.today')?.offsetLeft - el.clientWidth * 0.7
  }, [])

  // The squares light up in a wave, week by week, the first time they are seen.
  useLayoutEffect(() => {
    const el = scroller.current
    const mm = gsap.matchMedia()
    mm.add(MOTION, () => {
      const wave = gsap.from(el.querySelectorAll('.heat button'), {
        opacity: 0, scale: 0.3, duration: 0.35, ease: 'back.out(2)', clearProps: 'all', paused: true,
        delay: (i) => Math.floor(i / 7) * 0.016 + (i % 7) * 0.02,
      })
      // also true if the page opens already scrolled past the grid
      const seen = new IntersectionObserver(([e]) => {
        if (!e.isIntersecting && e.boundingClientRect.top > 0) return
        wave.play()
        seen.disconnect()
      }, { rootMargin: '0px 0px -15% 0px' })
      seen.observe(el)
      return () => seen.disconnect()
    })
    return () => mm.revert()
  }, [])

  function move(e) {
    const by = { ArrowLeft: -7, ArrowRight: 7, ArrowUp: -1, ArrowDown: 1 }[e.key]
    if (!by) return
    e.preventDefault()
    const next = addDays(day, by)
    if (next < FIRST || next > last) return
    setDay(next)
    e.currentTarget.querySelector(`[data-day="${next}"]`).focus()
  }

  const read = (form) => {
    const f = new FormData(form)
    return { problems: +f.get('problems'), minutes: +f.get('minutes'), note: f.get('note') }
  }

  function save(e) {
    e.preventDefault()
    const typedNow = read(e.currentTarget)
    const draft = { ...typedNow, note: typedNow.note.trim() }
    drafts.current[day] = draft
    onLog(day, draft).then((ok) => ok && drafts.current[day] === draft && delete drafts.current[day])
  }

  return (
    <section id="consistency" className="wrap">
      <div className="section-head">
        <h2>Consistency</h2>
        <dl className="stats">
          <div><dt>Current streak</dt><dd>{current}</dd></div>
          <div><dt>Longest streak</dt><dd>{max}</dd></div>
          <div><dt>Active days</dt><dd>{active}</dd></div>
        </dl>
      </div>

      <div className="heat-scroll" ref={scroller}>
        <div className="heat-months" aria-hidden="true">
          {MONTHS.map((d) => (
            <span key={d} style={{ gridColumn: Math.floor(daysBetween(FIRST, d) / 7) + 1 }}>{format(d, { month: 'short' })}</span>
          ))}
        </div>
        <div className="heat" role="group" aria-label="Daily log, use the arrow keys to move between days" onKeyDown={move}>
          {DAYS.map((d) => (
            <button key={d} data-day={d} data-level={level(log[d])} data-free={free.has(d) || undefined} data-exam={isExam(exams, d) || undefined} className={d === today ? 'today' : undefined}
              aria-current={d === today ? 'date' : undefined}
              disabled={d > last} aria-pressed={d === day} tabIndex={d === day ? 0 : -1} onClick={() => setDay(d)}
              aria-label={`${longDate(d)}, ${describe(d)}`} title={`${longDate(d)}: ${describe(d)}`} />
          ))}
        </div>
      </div>

      <div className="day">
        <div aria-live="polite">
          <h3>{day === today ? 'Today' : longDate(day)}</h3>
          <p>{entry ? `${summary(entry)}.` : 'Nothing logged yet.'} {entry?.note}</p>
          {isExam(exams, day) && <p>Exam day, so the streak is paused.</p>}
          <p className="quiet">One problem or 30 minutes keeps the streak. One missed day a week is free.</p>
        </div>
        {/* key resets the fields when another day is picked */}
        {canEdit ? <form key={day} onSubmit={save} onInput={(e) => { drafts.current[day] = read(e.currentTarget) }}>
          <label>Problems<input name="problems" type="number" min="0" max="99" required defaultValue={typed?.problems ?? 0} /></label>
          <label>Minutes<input name="minutes" type="number" min="0" max="960" required defaultValue={typed?.minutes ?? 0} /></label>
          <label className="note">{isPublic ? 'What you did (notes are public)' : 'What you did'}<input name="note" maxLength="120" defaultValue={typed?.note ?? ''} /></label>
          <button className="button">{day === today ? 'Log today' : 'Save this day'}</button>
        </form> : isPublic && <p className="quiet">Only the owner can log days. Notes are public.</p>}
      </div>

      <Exams exams={exams} canEdit={canEdit} onAdd={onAddExam} onRemove={onRemoveExam} />
    </section>
  )
}
