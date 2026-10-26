import { useCallback, useEffect, useRef, useState } from 'react'
import {
  addToLibrary,
  getMyLibraryItem,
  removeFromLibrary,
  updateLibraryStatus,
} from '../services/bookwormApi'
import { dbMessage } from '../services/dbErrors'

// This reader's library row for one book. Reads only once enabled (the book is
// loaded and the reader is known), and never reads anyone else's row.
// The write helpers return '' on success or a message to show. Updates are
// pessimistic: the saved value is shown only after the server confirms it.
export default function useLibraryItem(volumeId, userId, enabled) {
  const [item, setItem] = useState(null)
  const [loaded, setLoaded] = useState(false)
  const [loading, setLoading] = useState(enabled)
  const [saving, setSaving] = useState(false)
  const [loadError, setLoadError] = useState('')
  const requestId = useRef(0)
  const busy = useRef(false)

  const reload = useCallback(
    async (quiet) => {
      const mine = ++requestId.current
      if (!quiet) setLoading(true)
      setLoadError('')
      try {
        const row = await getMyLibraryItem(userId, volumeId)
        if (mine !== requestId.current) return // stale
        setItem(row)
        setLoaded(true)
      } catch (err) {
        if (mine !== requestId.current) return
        if (!quiet) setLoadError(dbMessage(err))
      } finally {
        if (mine === requestId.current) setLoading(false)
      }
    },
    [userId, volumeId],
  )

  useEffect(() => {
    setItem(null)
    setLoaded(false)
    setLoadError('')
    if (!enabled) {
      setLoading(false)
      return undefined
    }
    reload(false)
    return () => {
      // A counter, not a DOM ref: ignore any response after a change or unmount.
      // eslint-disable-next-line react-hooks/exhaustive-deps
      requestId.current++
    }
  }, [reload, enabled])

  const retry = useCallback(() => reload(false), [reload])

  const run = useCallback(
    async (action, apply) => {
      if (busy.current) return ''
      busy.current = true
      setSaving(true)
      const generation = requestId.current
      try {
        const result = await action()
        if (generation === requestId.current) apply(result)
        return ''
      } catch (err) {
        if (generation !== requestId.current) return ''
        // Already in the library, or the write matched nothing: show the truth.
        if (err?.code === '23505' || err?.code === 'NOT_SAVED') await reload(true)
        return dbMessage(err)
      } finally {
        busy.current = false
        setSaving(false)
      }
    },
    [reload],
  )

  const add = useCallback(
    () => run(() => addToLibrary(userId, volumeId), setItem),
    [run, userId, volumeId],
  )
  const setStatus = useCallback(
    (status) => run(() => updateLibraryStatus(userId, volumeId, status), setItem),
    [run, userId, volumeId],
  )
  const remove = useCallback(
    () => run(() => removeFromLibrary(userId, volumeId), () => setItem(null)),
    [run, userId, volumeId],
  )

  return { item, loaded, loading, saving, loadError, retry, add, setStatus, remove }
}
