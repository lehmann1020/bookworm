import { useCallback, useEffect, useRef } from 'react'
import { addLog, deleteLog, updateLog } from '../services/bookwormApi'
import { dbMessage } from '../services/dbErrors'

// Writes for the signed-in reader's own logs. Each helper returns '' on success
// or a message to show. After a success it calls onChanged (the logs re-fetch),
// so the list always shows what the server has, including the cascade after a
// book is removed. One write at a time.
export default function useLogActions(volumeId, userId, onChanged) {
  const busy = useRef(false)
  const generation = useRef(0)
  const changed = useRef(onChanged)

  useEffect(() => {
    changed.current = onChanged
  })
  // A new book or reader invalidates writes still in flight.
  useEffect(() => {
    generation.current++
  }, [volumeId, userId])

  const run = useCallback(async (action) => {
    if (busy.current) return 'Another change is still saving. Try again.'
    busy.current = true
    const mine = generation.current
    try {
      await action()
      if (mine === generation.current) changed.current?.()
      return ''
    } catch (err) {
      return mine === generation.current ? dbMessage(err) : ''
    } finally {
      busy.current = false
    }
  }, [])

  const add = useCallback(
    (values) => run(() => addLog(userId, volumeId, values)),
    [run, userId, volumeId],
  )
  const save = useCallback((logId, values) => run(() => updateLog(logId, values)), [run])
  const remove = useCallback((logId) => run(() => deleteLog(logId)), [run])

  return { add, save, remove }
}
