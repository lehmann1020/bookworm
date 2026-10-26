import { useState } from 'react'
import { Link } from 'react-router-dom'
import { focusSoon } from '../state/authHelpers'
import BookCover from './BookCover'
import ConfirmInline from './ConfirmInline'
import StatusSelect from './StatusSelect'

// One book in My Library. Details (title, authors, cover) come from the books
// function and may still be loading or have failed; the status select, Remove
// and the link to the book need only the volume id, so they always work.
export default function LibraryCard({ item, details, onRetry, onChangeStatus, onRemove }) {
  const [confirming, setConfirming] = useState(false)
  const book = details?.state === 'ok' ? details.book : null
  const failed = details?.state === 'error'
  const href = `/books/${item.id}`
  const openId = `library-open-${item.id}`
  const removeId = `library-remove-${item.id}`

  return (
    <article className="library-card">
      <div className="library-cover">
        {book ? (
          <Link to={href} tabIndex={-1} aria-hidden="true">
            <BookCover cover={book.cover} title={book.title} sizeClass="" />
          </Link>
        ) : (
          <div className="book-cover" aria-hidden="true">
            {failed ? <span className="book-cover-fallback">No cover</span> : <div className="skeleton" />}
          </div>
        )}
      </div>

      <div className="library-body">
        {book ? (
          <>
            <Link id={openId} className="library-title" to={href}>
              {book.title}
            </Link>
            <p className="book-author">
              {book.authors.length ? book.authors.join(', ') : 'Author unknown'}
            </p>
          </>
        ) : failed ? (
          <>
            <p className="library-title">Details unavailable</p>
            <div className="control-row">
              <button type="button" className="btn btn-secondary" onClick={() => onRetry(item.id)}>
                Retry
              </button>
              <Link id={openId} className="btn btn-secondary btn-link" to={href}>
                Open book
              </Link>
            </div>
          </>
        ) : (
          <>
            <div className="skeleton-line" aria-hidden="true" />
            <div className="skeleton-line short" aria-hidden="true" />
            <span className="visually-hidden" role="status">
              Loading details…
            </span>
            <Link id={openId} className="btn btn-secondary btn-link" to={href}>
              Open book
            </Link>
          </>
        )}

        <StatusSelect
          id={`library-status-${item.id}`}
          value={item.status}
          onChange={(next) => onChangeStatus(item.id, next)}
        />

        {confirming ? (
          <ConfirmInline
            message="Remove this book from your library? Your logs for this book will be deleted too."
            confirmLabel="Remove book"
            onConfirm={() => onRemove(item.id)}
            onCancel={() => {
              setConfirming(false)
              focusSoon(removeId)
            }}
          />
        ) : (
          <button
            type="button"
            id={removeId}
            className="btn btn-secondary"
            onClick={() => setConfirming(true)}
          >
            Remove from library
          </button>
        )}
      </div>
    </article>
  )
}
