import { useState } from 'react'

// Large cover for the book page, with a title tile when there is no cover.
export default function BookCover({ cover, title }) {
  const [failed, setFailed] = useState(false)
  const show = cover && !failed

  return (
    <div className="book-cover book-cover-large">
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
