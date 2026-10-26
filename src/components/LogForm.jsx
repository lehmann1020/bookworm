import { useEffect, useRef, useState } from 'react'
import { focusSoon } from '../state/authHelpers'

const MAX_BODY = 5000
const RATINGS = [
  ['', 'No rating'],
  ['1', '1 star'],
  ['2', '2 stars'],
  ['3', '3 stars'],
  ['4', '4 stars'],
  ['5', '5 stars'],
]

// Write or edit a log: text (required) and an optional rating. onSubmit gets
// { body, rating } and returns '' on success or a message. A failed save keeps
// the form filled in.
export default function LogForm({
  idPrefix,
  initial,
  submitLabel,
  onSubmit,
  onCancel,
  autoFocus = false,
}) {
  const [body, setBody] = useState(initial?.body ?? '')
  const [rating, setRating] = useState(initial?.rating ? String(initial.rating) : '')
  const [bodyError, setBodyError] = useState('')
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)
  const bodyRef = useRef(null)
  const busy = useRef(false)

  useEffect(() => {
    if (autoFocus) bodyRef.current?.focus()
  }, [autoFocus])

  async function submit(event) {
    event.preventDefault()
    if (busy.current) return
    const text = body.trim()
    setFormError('')
    if (!text) {
      setBodyError('Write something in your log.')
      bodyRef.current?.focus()
      return
    }
    if (text.length > MAX_BODY) {
      setBodyError(`Your log must be ${MAX_BODY} characters or fewer.`)
      bodyRef.current?.focus()
      return
    }
    setBodyError('')

    busy.current = true
    setSaving(true)
    const failure = await onSubmit({ body: text, rating: rating ? Number(rating) : null })
    busy.current = false
    setSaving(false)
    if (failure) {
      setFormError(failure)
      focusSoon(`${idPrefix}-form-error`)
    }
  }

  const bodyId = `${idPrefix}-body`
  const countId = `${idPrefix}-count`
  const errorId = `${idPrefix}-body-error`

  return (
    <form className="log-form" onSubmit={submit} noValidate>
      <div className="field">
        <label htmlFor={bodyId}>Your log</label>
        <textarea
          id={bodyId}
          ref={bodyRef}
          className="text-input textarea"
          rows={4}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          aria-invalid={bodyError ? 'true' : undefined}
          aria-describedby={bodyError ? `${countId} ${errorId}` : countId}
        />
        <p id={countId} className="field-note">
          {body.length} / {MAX_BODY}
        </p>
        {bodyError && (
          <p id={errorId} className="field-error" role="alert">
            {bodyError}
          </p>
        )}
      </div>
      <div className="field">
        <label htmlFor={`${idPrefix}-rating`}>Rating (optional)</label>
        <select
          id={`${idPrefix}-rating`}
          className="text-input select"
          value={rating}
          onChange={(e) => setRating(e.target.value)}
        >
          {RATINGS.map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </div>
      {formError && (
        <p id={`${idPrefix}-form-error`} className="field-error" role="alert" tabIndex={-1}>
          {formError}
        </p>
      )}
      <div className="control-row">
        <button type="submit" className="btn" disabled={saving}>
          {saving ? 'Saving…' : submitLabel}
        </button>
        <button type="button" className="btn btn-secondary" onClick={onCancel} disabled={saving}>
          Cancel
        </button>
      </div>
    </form>
  )
}
