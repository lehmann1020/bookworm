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

// Everyone's logs for one book, newest first. Reads only logs and the author's
// display name (profiles.display_name). Never library_items, never an email.
export async function getBookLogs(volumeId) {
  const { data, error } = await supabase
    .from('logs')
    .select('id, body, rating, created_at, profiles(display_name)')
    .eq('volume_id', volumeId)
    .order('created_at', { ascending: false })
    .limit(LOGS_LIMIT)
  if (error) throw new Error(error.message)

  return {
    limit: LOGS_LIMIT,
    logs: (data ?? []).map((row) => ({
      id: row.id,
      body: row.body,
      rating: row.rating,
      createdAt: row.created_at,
      name: row.profiles?.display_name || 'Reader',
    })),
  }
}
