import { useCallback, useEffect, useRef, useState } from 'react'
import { getBookLogs } from '../services/bookwormApi'

// Loads everyone's logs for one book. Separate from useBook, so a logs failure
// never hides the book.
export default function useBookLogs(id, enabled = true) {
  const [logs, setLogs] = useState([])
  const [limit, setLimit] = useState(0)
  const [loading, setLoading] = useState(enabled)
  const [error, setError] = useState(null)
  const requestId = useRef(0)

  const load = useCallback(async () => {
    const mine = ++requestId.current
    setLoading(true)
    setError(null)
    try {
      const result = await getBookLogs(id)
      if (mine !== requestId.current) return // stale
      setLogs(result.logs)
      setLimit(result.limit)
    } catch {
      if (mine !== requestId.current) return
      setError('Could not load logs. Try again.')
    } finally {
      if (mine === requestId.current) setLoading(false)
    }
  }, [id])

  useEffect(() => {
    setLogs([])
    setLimit(0)
    setError(null)
    if (!enabled) {
      setLoading(false)
      return undefined
    }
    load()
    return () => {
      // A counter, not a DOM ref: ignore any response after id change or unmount.
      // eslint-disable-next-line react-hooks/exhaustive-deps
      requestId.current++
    }
  }, [load, enabled])

  return { logs, limit, loading, error, retry: load }
}
