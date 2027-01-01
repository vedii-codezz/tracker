import { LINES } from './plan.js'

export default function WeekTasks({ week, done, onToggle }) {
  const rows = [
    ...['dsa', 'cs', 'ai'].map((id) => ({ id, name: LINES.find((l) => l.id === id).name, ...week[id] })),
    { id: 'goal', name: 'Finish line', task: week.goal, links: [] },
  ]
  return (
    <ul className="tasks">
      {rows.map(({ id, name, task, links }) => {
        const key = `${week.week}-${id}`
        return (
          <li key={id} className={id}>
            <label>
              <input type="checkbox" checked={!!done[key]} onChange={() => onToggle(key)} />
              <span><small>{name}</small>{task}</span>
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
