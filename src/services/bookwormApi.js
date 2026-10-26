import { supabase } from './supabase'

// Supabase table calls. Authorization is Row Level Security, not this file.

const LOGS_LIMIT = 50

// The signed-in reader's own display name. Reads display_name only, never an
// email (profiles has no email column).
export async function getMyProfile(userId) {
  const { data, error } = await supabase
    .from('profiles')
    .select('display_name')
    .eq('id', userId)
    .single()
  if (error) throw new Error(error.message)
  return { displayName: data.display_name }
}

// Errors from the calls below carry the database code (for example 23505) so
// the UI can explain them. Row Level Security is the real authorization; every
// call is also scoped to the reader's own user_id (or log id) as a second guard.
function dbError(error) {
  const err = new Error(error.message || 'Request failed')
  err.code = error.code
  err.status = error.status
  return err
}

// A write that matched no rows (RLS hid it, or it was already gone) is not a
// success, so the UI never pretends it saved.
function notSaved() {
  const err = new Error('No rows changed')
  err.code = 'NOT_SAVED'
  return err
}

// This reader's single library row for one book, or null. Never a list, never
// anyone else's row.
export async function getMyLibraryItem(userId, volumeId) {
  const { data, error } = await supabase
    .from('library_items')
    .select('id, status')
    .eq('user_id', userId)
    .eq('volume_id', volumeId)
    .maybeSingle()
  if (error) throw dbError(error)
  return data
}

// One page of the signed-in reader's library, newest first. There is no user_id
// filter on purpose: Row Level Security returns only this reader's rows, and it
// is the authorization. Selects volume_id, status and created_at only. Asks for
// one extra row to know whether more exist.
export async function getMyLibraryPage({ status, offset, limit = 20 }) {
  let query = supabase
    .from('library_items')
    .select('volume_id, status, created_at')
    .order('created_at', { ascending: false })
    .order('volume_id', { ascending: false })
    .range(offset, offset + limit)
  if (status) query = query.eq('status', status)

  const { data, error } = await query
  if (error) {
    // Paging past the end is an empty page, not a failure.
    if (error.code === 'PGRST103' || error.status === 416) {
      return { items: [], hasMore: false }
    }
    throw dbError(error)
  }
  const rows = data ?? []
  return {
    items: rows.slice(0, limit).map((row) => ({
      id: row.volume_id,
      volumeId: row.volume_id,
      status: row.status,
      createdAt: row.created_at,
    })),
    hasMore: rows.length > limit,
  }
}

// Inserts user_id and volume_id (and status only if given; the column default
// is want_to_read).
export async function addToLibrary(userId, volumeId, status) {
  const row = { user_id: userId, volume_id: volumeId }
  if (status) row.status = status
  const { data, error } = await supabase
    .from('library_items')
    .insert(row)
    .select('id, status')
    .single()
  if (error) throw dbError(error)
  return data
}

// Changes only status.
export async function updateLibraryStatus(userId, volumeId, status) {
  const { data, error } = await supabase
    .from('library_items')
    .update({ status })
    .eq('user_id', userId)
    .eq('volume_id', volumeId)
    .select('id, status')
  if (error) throw dbError(error)
  if (!data || data.length === 0) throw notSaved()
  return data[0]
}

// Deleting the row also deletes this reader's logs for the book (cascade).
export async function removeFromLibrary(userId, volumeId) {
  const { data, error } = await supabase
    .from('library_items')
    .delete()
    .eq('user_id', userId)
    .eq('volume_id', volumeId)
    .select('id')
  if (error) throw dbError(error)
  if (!data || data.length === 0) throw notSaved()
}

// Inserts user_id, volume_id, body and rating. The column has no default, and
// RLS requires user_id to equal the signed-in reader.
export async function addLog(userId, volumeId, { body, rating }) {
  const { error } = await supabase
    .from('logs')
    .insert({ user_id: userId, volume_id: volumeId, body, rating: rating ?? null })
  if (error) throw dbError(error)
}

// Changes only body and rating.
export async function updateLog(logId, { body, rating }) {
  const { data, error } = await supabase
    .from('logs')
    .update({ body, rating: rating ?? null })
    .eq('id', logId)
    .select('id')
  if (error) throw dbError(error)
  if (!data || data.length === 0) throw notSaved()
}

export async function deleteLog(logId) {
  const { data, error } = await supabase
    .from('logs')
    .delete()
    .eq('id', logId)
    .select('id')
  if (error) throw dbError(error)
  if (!data || data.length === 0) throw notSaved()
}

// Everyone's logs for one book, newest first. Reads only logs and the author's
// display name (profiles.display_name). Never library_items, never an email.
// user_id lets the page tell which logs are the signed-in reader's own (UX only).
export async function getBookLogs(volumeId) {
  const { data, error } = await supabase
    .from('logs')
    .select('id, user_id, body, rating, created_at, profiles(display_name)')
    .eq('volume_id', volumeId)
    .order('created_at', { ascending: false })
    .limit(LOGS_LIMIT)
  if (error) throw new Error(error.message)

  return {
    limit: LOGS_LIMIT,
    logs: (data ?? []).map((row) => ({
      id: row.id,
      userId: row.user_id,
      body: row.body,
      rating: row.rating,
      createdAt: row.created_at,
      name: row.profiles?.display_name || 'Reader',
    })),
  }
}
