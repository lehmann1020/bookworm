import { supabase } from './supabase'

// The only file that calls the books Edge Function. It is anonymous-callable,
// so these work whether or not anyone is logged in.

async function callBooks(body) {
  const { data, error } = await supabase.functions.invoke('books', { body })
  if (!error) return data

  // Non-2xx: the function replies { error: { code, message } }.
  let code = 'REQUEST_FAILED'
  let message = 'Could not reach the book service.'
  try {
    const payload = await error.context.json()
    if (payload?.error) {
      code = payload.error.code
      message = payload.error.message
    }
  } catch {
    // No JSON body (network failure): keep the defaults.
  }
  const err = new Error(message)
  err.code = code
  err.status = error.context?.status
  throw err
}

export const getHome = (page = 1) => callBooks({ action: 'home', page })

export const getGenre = (genre, page = 1) =>
  callBooks({ action: 'genre', genre, page })

export const searchBooks = (q, page = 1) =>
  callBooks({ action: 'search', q, page })

export const getBook = (id) => callBooks({ action: 'book', id })
