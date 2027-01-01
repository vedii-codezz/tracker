import { useEffect, useRef } from 'react'
import { LINES } from './plan.js'
import { MOTION, gsap } from './motion.js'

export default function WeekTasks({ week, done, canEdit, onToggle }) {
  const rows = [
    ...['dsa', 'cs', 'ai'].map((id) => ({ id, name: LINES.find((l) => l.id === id).name, ...week[id] })),
    { id: 'goal', name: 'Finish line', task: week.goal, links: [] },
  ]
  const list = useRef(null)
  const motion = useRef(null)
  useEffect(() => {
    motion.current = gsap.context(() => {}, list.current)
    return () => motion.current.revert()
  }, [])

  // The station floods with its line colour, then clears to show the tick.
  function fill(input) {
    if (!input.checked || !matchMedia(MOTION).matches) return
    const disc = input.closest('li').querySelector('.fill')
    motion.current.add(() => {
      gsap.timeline()
        .fromTo(disc, { opacity: 1, scale: 0 }, { scale: 1, duration: 0.25, ease: 'power2.out', overwrite: true })
        .to(disc, { opacity: 0, scale: 1.8, duration: 0.35, ease: 'power2.out', clearProps: 'all' })
        .fromTo(input, { scale: 0.7 }, { scale: 1, duration: 0.4, ease: 'back.out(3)', clearProps: 'transform' }, 0.2)
    })
  }

  return (
    <ul className="tasks" ref={list}>
      {rows.map(({ id, name, task, links }) => {
        const key = `${week.week}-${id}`
        return (
          <li key={id} className={id}>
            <label>
              <input type="checkbox" checked={!!done[key]} disabled={!canEdit} onChange={(e) => { fill(e.target); onToggle(key) }} />
              <span><small>{name}</small>{task}</span>
              <i className="fill" aria-hidden="true" />
            </label>
            {links.length > 0 && (
              <p>{links.map((l) => <a key={l.url} href={l.url} target="_blank" rel="noreferrer">{l.label}</a>)}</p>
            )}
          </li>
        )
      })}
    </ul>
  )
}
