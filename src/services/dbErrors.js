// Turns an error from the library and log calls into text a reader can act on.
// Raw database messages are never shown.
export function dbMessage(err) {
  const code = String(err?.code ?? '')
  const text = String(err?.message ?? '')

  if (code === '23505') return 'This book is already in your library.'
  if (code === '23503') return 'Add this book to your library first.'
  if (code === '23514') return 'Check the log text and rating, then try again.'
  if (code === 'NOT_SAVED') return 'That change was not saved. Try again.'
  if (
    code === '42501' ||
    code === 'PGRST301' ||
    err?.status === 401 ||
    /jwt expired/i.test(text)
  ) {
    return 'Please log in again.'
  }
  if (/failed to fetch|networkerror|load failed/i.test(text)) {
    return 'Could not reach the server. Check your connection and try again.'
  }
  return 'Could not save. Try again.'
}
