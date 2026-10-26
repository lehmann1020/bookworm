import { useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import LibraryCard from '../components/LibraryCard'
import useBookDetails from '../hooks/useBookDetails'
import useBookList from '../hooks/useBookList'
import {
  getMyLibraryPage,
  removeFromLibrary,
  updateLibraryStatus,
} from '../services/bookwormApi'
import { dbMessage } from '../services/dbErrors'
import { useAuth } from '../state/AuthContext'
import { focusSoon } from '../state/authHelpers'
import { STATUSES, statusLabel } from '../statuses'

const PAGE_SIZE = 20

function LibraryList({ status }) {
  const { user } = useAuth()
  // Rows that left the list (removed, or moved out of the filter). The server's
  // next page starts that many rows earlier, so nothing is skipped.
  const removed = useRef(0)
  const [notice, setNotice] = useState('')

  const list = useBookList(
    (page) => {
      if (page === 1) removed.current = 0
      return getMyLibraryPage({
        status,
        offset: Math.max(0, (page - 1) * PAGE_SIZE - removed.current),
        limit: PAGE_SIZE,
      })
    },
    [status],
  )
  const { books, hasMore, loading, error, loaded, loadMore, retry, mutate } = list

  const ids = useMemo(() => books.map((book) => book.id), [books])
  const { details, retry: retryDetails } = useBookDetails(ids)

  // A card leaves only after the server confirmed the change.
  function leave(volumeId) {
    const index = books.findIndex((book) => book.id === volumeId)
    const neighbour = books[index + 1] ?? books[index - 1]
    removed.current += 1
    mutate((prev) => prev.filter((book) => book.id !== volumeId))
    focusSoon(neighbour ? `library-open-${neighbour.id}` : 'library-heading')
  }

  async function changeStatus(volumeId, next) {
    if (!user) return 'Please log in again.'
    try {
      await updateLibraryStatus(user.id, volumeId, next)
    } catch (err) {
      return dbMessage(err)
    }
    if (status) {
      leave(volumeId)
      setNotice(`Moved to ${statusLabel(next)}.`)
    } else {
      mutate((prev) =>
        prev.map((book) => (book.id === volumeId ? { ...book, status: next } : book)),
      )
    }
    return ''
  }

  async function removeBook(volumeId) {
    if (!user) return 'Please log in again.'
    try {
      await removeFromLibrary(user.id, volumeId)
    } catch (err) {
      return dbMessage(err)
    }
    leave(volumeId)
    setNotice('Removed from your library.')
    return ''
  }

  const initialLoading = loading && books.length === 0
  const empty = loaded && !loading && !error && books.length === 0 && !hasMore

  return (
    <div>
      <p className="visually-hidden" role="status">
        {notice}
      </p>

      {initialLoading && (
        <p className="status" role="status">
          Loading your library…
        </p>
      )}

      {books.length > 0 && (
        <ul className="library-list">
          {books.map((item) => (
            <li key={item.id}>
              <LibraryCard
                item={item}
                details={details[item.id]}
                onRetry={retryDetails}
                onChangeStatus={changeStatus}
                onRemove={removeBook}
              />
            </li>
          ))}
        </ul>
      )}

      {empty && status && (
        <div className="status">
          <p>No books marked {statusLabel(status)}.</p>
          <Link className="btn btn-link" to="/library">
            Show all
          </Link>
        </div>
      )}
      {empty && !status && (
        <div className="status">
          <p>Your library is empty.</p>
          <div className="control-row empty-actions">
            <Link className="btn btn-link" to="/search">
              Search for books
            </Link>
            <Link className="btn btn-secondary btn-link" to="/">
              Browse Home
            </Link>
          </div>
        </div>
      )}

      {error && (
        <div className="status error" role="alert">
          <p>
            {error.rateLimited
              ? error.message
              : 'Could not load your library. Try again.'}
          </p>
          <button type="button" className="btn" onClick={retry}>
            Retry
          </button>
        </div>
      )}

      {hasMore && !error && (
        <div className="load-more">
          <button
            type="button"
            className="btn"
            onClick={loadMore}
            disabled={loading}
            aria-busy={loading}
          >
            {loading ? 'Loading…' : 'Load more'}
          </button>
        </div>
      )}
    </div>
  )
}

export default function Library() {
  const [params] = useSearchParams()
  const raw = params.get('status') ?? ''
  // Anything that is not one of the three statuses means All.
  const status = statusLabel(raw) ? raw : ''

  const filters = [{ value: '', label: 'All' }, ...STATUSES]

  return (
    <main className="page">
      <h1 id="library-heading" tabIndex={-1}>
        My library
      </h1>
      <nav aria-label="Filter by status">
        <ul className="genre-chips">
          {filters.map((filter) => (
            <li key={filter.value || 'all'}>
              <Link
                className="chip"
                to={filter.value ? `/library?status=${filter.value}` : '/library'}
                aria-current={filter.value === status ? 'page' : undefined}
              >
                {filter.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      {/* Keyed by the filter, so a change starts from a clean list. */}
      <LibraryList key={status} status={status} />
    </main>
  )
}
