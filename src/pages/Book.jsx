import { Link, useParams } from 'react-router-dom'
import BookCover from '../components/BookCover'
import LogList from '../components/LogList'
import useBook from '../hooks/useBook'
import useBookLogs from '../hooks/useBookLogs'

export default function Book() {
  const { id } = useParams()
  const { book, loading, error, retry } = useBook(id)
  // Logs start only after the book has loaded. Always called (hook order), and
  // never fetched while loading or on any book error, including not found.
  const logs = useBookLogs(id, Boolean(book) && !loading && !error)

  if (error?.notFound) {
    return (
      <main className="page">
        <h1>Book not found</h1>
        <p className="status" role="alert">
          Book not found.
        </p>
        <p className="status">
          <Link className="btn btn-link" to="/">
            Back to Home
          </Link>
        </p>
      </main>
    )
  }

  if (error) {
    return (
      <main className="page">
        <div className="status error" role="alert">
          <p>{error.message}</p>
          <button type="button" className="btn" onClick={retry}>
            Retry
          </button>
        </div>
      </main>
    )
  }

  if (loading || !book) {
    return (
      <main className="page">
        <p className="status" role="status">
          Loading book…
        </p>
      </main>
    )
  }

  const paragraphs = book.description ? book.description.split(/\n{2,}/) : []

  return (
    <main className="page">
      <div className="book-detail">
        <BookCover cover={book.cover} title={book.title} />
        <div className="book-info">
          <h1>{book.title}</h1>
          <p className="book-authors">
            {book.authors.length ? book.authors.join(', ') : 'Author unknown'}
          </p>
          <p className="book-meta">
            {book.publishedDate
              ? `Published ${book.publishedDate}`
              : 'Published date unknown'}
          </p>
          <p className="book-meta">
            {book.pageCount ? `${book.pageCount} pages` : 'Page count unknown'}
          </p>
          {paragraphs.length ? (
            <div className="book-description">
              {paragraphs.map((text, i) => (
                <p key={i}>{text}</p>
              ))}
            </div>
          ) : (
            <p className="book-meta">No description available.</p>
          )}
          <section className="actions-placeholder" aria-label="Library actions">
            Library actions will appear here.
          </section>
        </div>
      </div>
      <LogList {...logs} />
    </main>
  )
}
