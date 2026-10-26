import BookCard from './BookCard'

// Renders the list states for any page that uses useBookList.
export default function BookGrid({ list, emptyMessage = 'No books found.' }) {
  const { books, hasMore, loading, error, loaded, loadMore, retry } = list
  const initialLoading = loading && books.length === 0
  // Empty only when the last page is loaded and nothing more can come.
  const empty = loaded && !loading && !error && books.length === 0 && !hasMore

  return (
    <div>
      {initialLoading && (
        <p className="status" role="status">
          Loading books…
        </p>
      )}

      {books.length > 0 && (
        <ul className="book-grid">
          {books.map((book) => (
            <li key={book.id}>
              <BookCard book={book} />
            </li>
          ))}
        </ul>
      )}

      {empty && <p className="status">{emptyMessage}</p>}

      {loaded && !loading && !error && books.length === 0 && hasMore && (
        <p className="status">
          Nothing on this page yet. Load more to keep looking.
        </p>
      )}

      {error && (
        <div className="status error" role="alert">
          <p>{error.message}</p>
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
