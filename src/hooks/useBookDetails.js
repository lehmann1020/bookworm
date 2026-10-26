import { useCallback, useEffect, useRef, useState } from 'react'
import { getBook } from '../services/booksApi'

// Title, authors and cover for the library list, which stores only volume ids.
// At most MAX_IN_FLIGHT requests run at once; the rest wait their turn. Results
// are kept in component state only (no cache) and are keyed by volume id, so a
// late answer can only fill its own card. Any failure, including not found,
// becomes { state: 'error' } so the card can offer Retry.
const MAX_IN_FLIGHT = 4

export default function useBookDetails(ids) {
  const [details, setDetails] = useState({})
  const wanted = useRef([])
  const started = useRef(new Set())
  const inFlight = useRef(new Set())
  const alive = useRef(true)

  useEffect(() => {
    alive.current = true
    return () => {
      alive.current = false
    }
  }, [])

  const pump = useCallback(function pump() {
    if (!alive.current) return
    for (const id of wanted.current) {
      if (inFlight.current.size >= MAX_IN_FLIGHT) break
      if (started.current.has(id)) continue
      started.current.add(id)
      inFlight.current.add(id)
      setDetails((prev) => ({ ...prev, [id]: { state: 'loading' } }))
      getBook(id)
        .then((book) => ({ state: 'ok', book }))
        .catch(() => ({ state: 'error' }))
        .then((entry) => {
          inFlight.current.delete(id)
          if (!alive.current) return
          setDetails((prev) => ({ ...prev, [id]: entry }))
          pump()
        })
    }
  }, [])

  // Ids that are still on screen are started as slots free up; ids for cards
  // that already left the list are skipped.
  useEffect(() => {
    wanted.current = ids
    pump()
  }, [ids, pump])

  const retry = useCallback(
    (id) => {
      started.current.delete(id)
      setDetails((prev) => ({ ...prev, [id]: { state: 'loading' } }))
      pump()
    },
    [pump],
  )

  return { details, retry }
}
