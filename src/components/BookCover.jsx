import { useState } from 'react'

// Cover with a title tile when there is no cover. Large by default (the book
// page); pass another sizeClass for a smaller one.
export default function BookCover({ cover, title, sizeClass = 'book-cover-large' }) {
  const [failed, setFailed] = useState(false)
  const show = cover && !failed

  return (
    <div className={`book-cover ${sizeClass}`.trim()}>
      {show ? (
        <img src={cover} alt={`Cover of ${title}`} onError={() => setFailed(true)} />
      ) : (
        <span className="book-cover-fallback" role="img" aria-label={`No cover for ${title}`}>
          {title}
        </span>
      )}
    </div>
  )
}
