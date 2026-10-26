import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { focusSoon } from '../state/authHelpers'
import ConfirmInline from './ConfirmInline'
import LogForm from './LogForm'

const STATUSES = [
  ['want_to_read', 'Want to read'],
  ['reading', 'Reading'],
  ['finished', 'Finished'],
]

// The library area on the Book page: log-in prompt, Add to library, or (for a
// book in the reader's library) status, Write a log and Remove. This is UX
// only; Row Level Security is the real authorization.
export default function LibraryControls({
  authLoading,
  user,
  library,
  from,
  onRemove,
  onAddLog,
}) {
  const { item } = library
  const [message, setMessage] = useState('')
  const [saved, setSaved] = useState(false)
  const [pendingStatus, setPendingStatus] = useState(null)
  const [confirming, setConfirming] = useState(false)
  const [showForm, setShowForm] = useState(false)
  const statusRef = useRef(null)
  const addRef = useRef(null)
  const logButtonRef = useRef(null)
  const focusStatus = useRef(false)
  const focusAdd = useRef(false)

  // Focus follows the change: the status select after adding, the Add button
  // after removing.
  useEffect(() => {
    if (item && focusStatus.current) {
      statusRef.current?.focus()
      focusStatus.current = false
    }
    if (!item && focusAdd.current) {
      addRef.current?.focus()
      focusAdd.current = false
    }
  }, [item])

  async function add() {
    setMessage('')
    focusStatus.current = true
    const failure = await library.add()
    if (failure) {
      focusStatus.current = false
      setMessage(failure)
    }
  }

  async function changeStatus(event) {
    const next = event.target.value
    setMessage('')
    setSaved(false)
    setPendingStatus(next)
    const failure = await library.setStatus(next)
    setPendingStatus(null)
    if (failure) setMessage(failure)
    else setSaved(true)
  }

  async function addLog(values) {
    const failure = await onAddLog(values)
    if (!failure) {
      setShowForm(false)
      logButtonRef.current?.focus()
    }
    return failure
  }

  async function confirmRemove() {
    focusAdd.current = true
    const failure = await onRemove()
    if (failure) {
      focusAdd.current = false
    } else {
      setConfirming(false)
      setShowForm(false)
      setSaved(false)
      setMessage('')
    }
    return failure
  }

  let content
  if (authLoading || (user && !library.loaded && !library.loadError)) {
    // Same-sized empty box while auth and the library row load: no flash.
    content = <div className="controls-pending" aria-hidden="true" />
  } else if (!user) {
    content = (
      <>
        <p className="book-meta">Log in to add this book to your library.</p>
        <Link className="btn btn-link" to="/login" state={{ from }}>
          Log in
        </Link>
      </>
    )
  } else if (!library.loaded) {
    content = (
      <div className="status error form-message" role="alert">
        <p>{library.loadError}</p>
        <button type="button" className="btn" onClick={library.retry}>
          Retry
        </button>
      </div>
    )
  } else if (!item) {
    content = (
      <>
        <button
          type="button"
          className="btn"
          ref={addRef}
          onClick={add}
          disabled={library.saving}
        >
          {library.saving ? 'Adding…' : 'Add to library'}
        </button>
        {message && (
          <p className="field-error" role="alert">
            {message}
          </p>
        )}
      </>
    )
  } else {
    content = (
      <>
        <div className="field">
          <label htmlFor="library-status">Reading status</label>
          <select
            id="library-status"
            ref={statusRef}
            className="text-input select"
            value={pendingStatus ?? item.status}
            onChange={changeStatus}
            disabled={library.saving}
          >
            {STATUSES.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
          <p className="field-note" role="status">
            {pendingStatus ? 'Saving…' : saved ? 'Saved.' : ''}
          </p>
          {message && (
            <p className="field-error" role="alert">
              {message}
            </p>
          )}
        </div>

        <div className="control-row">
          <button
            type="button"
            className="btn"
            ref={logButtonRef}
            aria-expanded={showForm}
            onClick={() => setShowForm((open) => !open)}
          >
            Write a log
          </button>
          {!confirming && (
            <button
              type="button"
              id="remove-book-btn"
              className="btn btn-secondary"
              onClick={() => setConfirming(true)}
            >
              Remove from library
            </button>
          )}
        </div>

        {confirming && (
          <ConfirmInline
            message="Remove this book from your library? Your logs for this book will be deleted too."
            confirmLabel="Remove book"
            onConfirm={confirmRemove}
            onCancel={() => {
              setConfirming(false)
              focusSoon('remove-book-btn')
            }}
          />
        )}

        {showForm && (
          <LogForm
            idPrefix="new-log"
            submitLabel="Save log"
            autoFocus
            onSubmit={addLog}
            onCancel={() => {
              setShowForm(false)
              logButtonRef.current?.focus()
            }}
          />
        )}
      </>
    )
  }

  return (
    <section className="library-controls" aria-label="Library actions">
      {content}
    </section>
  )
}
