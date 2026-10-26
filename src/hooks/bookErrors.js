// Turns an error thrown by booksApi.js into the message readers see. Shared by
// the book lists and the book page so both say the same thing.
export function toError(err) {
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
