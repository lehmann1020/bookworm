import { useState } from 'react'
import { STATUSES } from '../statuses'

// Native status select for a library card. onChange(next) returns '' on success
// or a message. Pessimistic: the saved value shows only after the server
// confirms, and a failure reverts the display.
export default function StatusSelect({ id, value, onChange }) {
  const [pending, setPending] = useState(null)
  const [saved, setSaved] = useState(false)
  const [message, setMessage] = useState('')

  async function change(event) {
    const next = event.target.value
    setMessage('')
    setSaved(false)
    setPending(next)
    const failure = await onChange(next)
    setPending(null)
    if (failure) setMessage(failure)
    else setSaved(true)
  }

  return (
    <div className="field">
      <label htmlFor={id}>Reading status</label>
      <select
        id={id}
        className="text-input select"
        value={pending ?? value}
        onChange={change}
        disabled={Boolean(pending)}
      >
        {STATUSES.map((status) => (
          <option key={status.value} value={status.value}>
            {status.label}
          </option>
        ))}
      </select>
      <p className="field-note" role="status">
        {pending ? 'Saving…' : saved ? 'Saved.' : ''}
      </p>
      {message && (
        <p className="field-error" role="alert">
          {message}
        </p>
      )}
    </div>
  )
}
