import { useRef, useState } from 'react'
import { END, FIRST, format } from './plan.js'

const date = (d) => format(d, { day: 'numeric', month: 'long' })
const label = ({ first, last }) => (first === last ? date(first) : `${date(first)} to ${date(last)}`)

export default function Exams({ exams, canEdit, onAdd, onRemove }) {
  const [first, setFirst] = useState('')
  const firstField = useRef(null)

  async function add(e) {
    e.preventDefault()
    const form = e.currentTarget
    const range = Object.fromEntries(new FormData(form))
    // On failure the dates stay in the fields.
    if (await onAdd(range)) {
      form.reset()
      setFirst('')
    }
  }

  return (
    <div className="exams">
      <h3>Exam mode</h3>
      <p className="quiet">Days inside an exam range neither break nor extend the streak.</p>
      {exams.length === 0 && <p>No exam dates set.</p>}
      <ul>
        {exams.map((x) => (
          <li key={`${x.first} ${x.last}`}>
            {label(x)}
            {canEdit && <button className="link" aria-label={`Remove exam dates, ${label(x)}`} onClick={async () => (await onRemove(x)) && firstField.current.focus()}>Remove</button>}
          </li>
        ))}
      </ul>
      {canEdit && (
        <form onSubmit={add}>
          <label>First day<input ref={firstField} name="first" type="date" required min={FIRST} max={END} onChange={(e) => setFirst(e.target.value)} /></label>
          <label>Last day<input name="last" type="date" required min={first || FIRST} max={END} /></label>
          <button className="button">Add exam dates</button>
        </form>
      )}
    </div>
  )
}
