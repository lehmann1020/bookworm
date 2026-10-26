import { useCallback, useEffect, useRef, useState } from 'react'

// Shared by Home, Search and Genre. The caller passes fetchPage(page), which
// returns { items, page, hasMore }, and deps: when deps change the list resets
// and page 1 is fetched again. Set enabled to false to skip fetching.

const MAX_PAGE = 24

function toError(err) {
  const code = err?.code ?? 'REQUEST_FAILED'
  const rateLimited = code === 'RATE_LIMITED' || err?.status === 429
  const upstream =
    code === 'UPSTREAM_ERROR' ||
    code === 'UPSTREAM_TIMEOUT' ||
    err?.status === 502 ||
    err?.status === 504

  let message = 'Could not load books. Try again.'
  if (rateLimited) {
    message = 'Too many requests. Please try again in a few seconds.'
  } else if (upstream && err?.message) {
    // The function's own text, e.g. "Google Books is unavailable right now."
    message = err.message
  } else if (code === 'REQUEST_FAILED') {
    // No reply from the function at all: a real network failure.
    message = 'Could not load books. Check your connection and try again.'
  }
  return { code, rateLimited, message }
}

export default function useBookList(fetchPage, deps = [], enabled = true) {
  const [books, setBooks] = useState([])
  const [page, setPage] = useState(0)
  const [hasMore, setHasMore] = useState(false)
  const [loading, setLoading] = useState(enabled)
  const [error, setError] = useState(null)
  const [loaded, setLoaded] = useState(false)

  // Latest fetchPage without making it an effect dependency.
  const fetchRef = useRef(fetchPage)
  useEffect(() => {
    fetchRef.current = fetchPage
  })

  const requestId = useRef(0)
  const busy = useRef(false)
  const pageRef = useRef(0)

  const run = useCallback(async (target, reset) => {
    const id = ++requestId.current
    busy.current = true
    setLoading(true)
    setError(null)
    try {
      const result = await fetchRef.current(target)
      if (id !== requestId.current) return // stale: inputs changed or unmounted
      const items = Array.isArray(result?.items) ? result.items : []
      setBooks((prev) => {
        const base = reset ? [] : prev
        const seen = new Set(base.map((b) => b.id))
        return [...base, ...items.filter((b) => !seen.has(b.id))]
      })
      pageRef.current = target
      setPage(target)
      setHasMore(Boolean(result?.hasMore) && target < MAX_PAGE)
      setLoaded(true)
    } catch (err) {
      if (id !== requestId.current) return
      setError(toError(err))
    } finally {
      if (id === requestId.current) {
        busy.current = false
        setLoading(false)
      }
    }
  }, [])

  useEffect(() => {
    // Invalidate anything in flight, then start over from page 1.
    requestId.current++
    busy.current = false
    pageRef.current = 0
    setBooks([])
    setPage(0)
    setHasMore(false)
    setError(null)
    setLoaded(false)
    if (!enabled) {
      setLoading(false)
      return undefined
    }
    run(1, true)
    return () => {
      // eslint-disable-next-line react-hooks/exhaustive-deps
      requestId.current++ // a counter, not a DOM ref: ignore the response after unmount or input change
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [run, enabled, ...deps])

  const loadMore = useCallback(() => {
    if (busy.current || pageRef.current >= MAX_PAGE) return
    run(pageRef.current + 1, false)
  }, [run])

  // Re-request whichever page failed: page 1 if nothing loaded yet.
  const retry = useCallback(() => {
    if (busy.current) return
    run(pageRef.current + 1, false)
  }, [run])

  return { books, page, hasMore, loading, error, loaded, loadMore, retry }
}
