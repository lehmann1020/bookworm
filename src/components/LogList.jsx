import { useRef, useState } from 'react'
import { focusSoon } from '../state/authHelpers'
import ConfirmInline from './ConfirmInline'
import LogForm from './LogForm'

function formatDate(iso) {
  const date = new Date(iso)
  return Number.isNaN(date.getTime()) ? '' : date.toLocaleDateString()
}

// "Everyone's logs" for the book page: loading, error, empty and list states.
// Rows written by the signed-in reader (currentUserId) get Edit and Delete.
// That is UX only; Row Level Security decides who can really change a log.
export default function LogList({
  logs,
  limit,
  loading,
  error,
  retry,
  currentUserId,
  onSave,
  onDelete,
}) {
  const [editingId, setEditingId] = useState(null)
  const [deletingId, setDeletingId] = useState(null)
  const headingRef = useRef(null)

  // An open editor or confirm closes by itself when its log is gone.
  const editing = logs.some((log) => log.id === editingId) ? editingId : null
  const deleting = logs.some((log) => log.id === deletingId) ? deletingId : null

  return (
    <section className="logs" aria-labelledby="logs-heading">
      <h2 id="logs-heading" ref={headingRef} tabIndex={-1}>
        Everyone&apos;s logs
      </h2>

      {loading && (
        <p className="status" role="status">
          Loading logs…
        </p>
      )}

      {error && (
        <div className="status error" role="alert">
          <p>{error}</p>
          <button type="button" className="btn" onClick={retry}>
            Retry
          </button>
        </div>
      )}

      {!loading && !error && logs.length === 0 && (
        <p className="status">No logs yet.</p>
      )}

      {logs.length > 0 && (
        <ul className="log-list">
          {logs.map((log) => {
            const mine = Boolean(currentUserId) && log.userId === currentUserId
            if (mine && editing === log.id) {
              return (
                <li key={log.id} className="log">
                  <LogForm
                    idPrefix={`edit-${log.id}`}
                    initial={{ body: log.body, rating: log.rating }}
                    submitLabel="Save changes"
                    autoFocus
                    onSubmit={async (values) => {
                      const failure = await onSave(log.id, values)
                      if (!failure) {
                        setEditingId(null)
                        focusSoon(`edit-btn-${log.id}`)
                      }
                      return failure
                    }}
                    onCancel={() => {
                      setEditingId(null)
                      focusSoon(`edit-btn-${log.id}`)
                    }}
                  />
                </li>
              )
            }
            return (
              <li key={log.id} className="log">
                <div className="log-head">
                  <strong>{log.name}</strong>
                  <time dateTime={log.createdAt}>{formatDate(log.createdAt)}</time>
                  {log.rating && (
                    <span className="log-rating">
                      <span aria-hidden="true">{'★'.repeat(log.rating)}</span>
                      <span className="visually-hidden">
                        Rated {log.rating} out of 5
                      </span>
                    </span>
                  )}
                </div>
                <p className="log-body">{log.body}</p>
                {mine && deleting !== log.id && (
                  <div className="control-row">
                    <button
                      type="button"
                      id={`edit-btn-${log.id}`}
                      className="btn btn-secondary"
                      onClick={() => {
                        setDeletingId(null)
                        setEditingId(log.id)
                      }}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      id={`delete-btn-${log.id}`}
                      className="btn btn-secondary"
                      onClick={() => setDeletingId(log.id)}
                    >
                      Delete
                    </button>
                  </div>
                )}
                {mine && deleting === log.id && (
                  <ConfirmInline
                    message="Delete this log?"
                    confirmLabel="Delete"
                    onConfirm={async () => {
                      const failure = await onDelete(log.id)
                      if (!failure) {
                        setDeletingId(null)
                        headingRef.current?.focus()
                      }
                      return failure
                    }}
                    onCancel={() => {
                      setDeletingId(null)
                      focusSoon(`delete-btn-${log.id}`)
                    }}
                  />
                )}
              </li>
            )
          })}
        </ul>
      )}

      {limit > 0 && logs.length === limit && (
        <p className="status">Showing the {limit} newest logs.</p>
      )}
    </section>
  )
}
