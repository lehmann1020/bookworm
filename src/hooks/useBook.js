import { useCallback, useEffect, useRef, useState } from 'react'
import { getBook } from '../services/booksApi'
import { toError } from './bookErrors'

// Loads one book by id. Does not depend on the page the reader came from.
// error is { notFound, rateLimited, message } or null. A missing book has no
// Retry; server, 429 and network errors do.
export default function useBook(id) {
  const [book, setBook] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const requestId = useRef(0)

  const load = useCallback(async () => {
    const mine = ++requestId.current
    setLoading(true)
    setError(null)
    try {
      const result = await getBook(id)
      if (mine !== requestId.current) return // stale
      setBook(result)
    } catch (err) {
      if (mine !== requestId.current) return
      const notFound = err?.code === 'NOT_FOUND' || err?.code === 'INVALID_ID'
      const shaped = toError(err)
      setBook(null)
      setError({
        notFound,
        rateLimited: shaped.rateLimited,
        message: notFound
          ? 'Book not found.'
          : shaped.message.replace('load books', 'load this book'),
      })
    } finally {
      if (mine === requestId.current) setLoading(false)
    }
  }, [id])

  useEffect(() => {
    setBook(null)
    load()
    return () => {
      // A counter, not a DOM ref: ignore any response after id change or unmount.
      // eslint-disable-next-line react-hooks/exhaustive-deps
      requestId.current++
    }
  }, [load])

  return { book, loading, error, retry: load }
}
