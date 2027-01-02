import { useState } from 'react'
import { WEEKS, LINES, PHASES, weekRange } from './plan.js'

// What sits over the map during the ride. It keeps its own week, so scrolling re-renders only this.
export default function RideHud({ show }) {
  const [n, setN] = useState(1)
  show.current = setN
  const week = WEEKS[n - 1]
  return (
    <div className="ride-hud">
      <p className="ride-phase">{PHASES[week.phase - 1]}</p>
      <div className="ride-panel">
        <h3>Week {n}</h3>
        <p>{weekRange(week)}</p>
        <dl>
          {['dsa', 'cs', 'ai'].map((id) => (
            <div key={id}>
              <dt>{LINES.find((l) => l.id === id).name}</dt>
              <dd>{week[id].task}</dd>
            </div>
          ))}
        </dl>
      </div>
      <button type="button" className="ride-skip">Skip the ride</button>
    </div>
  )
}
