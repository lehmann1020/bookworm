// Small helpers shared by the login and signup pages and the route guards.

// Where to go after signing in. Only a same-origin path is allowed: a string
// that starts with a single "/" (not "//" or "/\"). Anything else goes to the
// library.
export function safeDestination(from) {
  if (
    typeof from === 'string' &&
    from.startsWith('/') &&
    !from.startsWith('//') &&
    !from.startsWith('/\\')
  ) {
    return from
  }
  return '/library'
}

// Moves focus after React has drawn the new message or error.
export function focusSoon(id) {
  requestAnimationFrame(() => document.getElementById(id)?.focus())
}
