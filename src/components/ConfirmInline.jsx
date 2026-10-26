import { useEffect, useId, useRef, useState } from 'react'

// A small in-place "are you sure?" step. Focus starts on Cancel (the safe
// choice) and Escape cancels. onConfirm returns '' on success or a message.
export default function ConfirmInline({ message, confirmLabel, onConfirm, onCancel }) {
  const messageId = useId()
  const cancelRef = useRef(null)
  const busy = useRef(false)
  const [working, setWorking] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    cancelRef.current?.focus()
  }, [])

  async function confirm() {
    if (busy.current) return
    busy.current = true
    setWorking(true)
    setError('')
    const failure = await onConfirm()
    busy.current = false
    setWorking(false)
    if (failure) setError(failure)
  }

  return (
    <div
      className="inline-confirm"
      role="group"
      aria-describedby={messageId}
      onKeyDown={(e) => {
        if (e.key === 'Escape') onCancel()
      }}
    >
      <p id={messageId}>{message}</p>
      <div className="control-row">
        <button type="button" className="btn btn-danger" onClick={confirm} disabled={working}>
          {working ? 'Working…' : confirmLabel}
        </button>
        <button
          type="button"
          className="btn btn-secondary"
          ref={cancelRef}
          onClick={onCancel}
          disabled={working}
        >
          Cancel
        </button>
      </div>
      {error && (
        <p className="field-error" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}
