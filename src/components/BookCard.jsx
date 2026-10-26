import { useState } from 'react'
import { Link } from 'react-router-dom'

export default function BookCard({ book }) {
  const [imgFailed, setImgFailed] = useState(false)
  const showCover = book.cover && !imgFailed
  const authors = Array.isArray(book.authors) ? book.authors : []

  return (
    <Link className="book-card" to={`/books/${book.id}`}>
      <div className="book-cover">
        {showCover ? (
          <img
            src={book.cover}
            alt=""
            loading="lazy"
            onError={() => setImgFailed(true)}
          />
        ) : (
          <span className="book-cover-fallback" aria-hidden="true">
            {book.title}
          </span>
        )}
      </div>
      <span className="book-title">{book.title}</span>
      <span
        className={authors.length ? 'book-author' : 'book-author muted'}
        title={authors.length ? authors.join(', ') : undefined}
      >
        {authors.length ? authors.join(', ') : 'Author unknown'}
      </span>
    </Link>
  )
}
