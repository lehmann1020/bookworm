// Turns a Supabase auth error into text a reader can act on. Raw messages are
// never shown. Wrong password and unknown email give the same message.

const RATE_LIMIT = 'Too many attempts. Please wait a minute and try again.'

export function authMessage(error) {
  const code = error?.code

  switch (code) {
    case 'invalid_credentials':
      return 'Email or password is incorrect.'
    case 'user_already_exists':
    case 'email_exists':
      return 'An account with this email already exists. Try logging in.'
    case 'weak_password':
      return 'That password is too weak. Use a longer password that is harder to guess.'
    case 'over_request_rate_limit':
    case 'over_email_send_rate_limit':
      return RATE_LIMIT
    case 'email_not_confirmed':
      return 'Confirm your email first. Check your inbox for the link.'
    case 'validation_failed':
    case 'email_address_invalid':
      return 'Enter a valid email address.'
    case 'signup_disabled':
      return 'Sign up is closed right now.'
    case 'unexpected_failure':
      // The database rejected the new account, usually because of the display name.
      return 'Could not create the account. Check that the display name is 1 to 40 characters and try again.'
    default:
      break
  }

  if (error?.status === 429) return RATE_LIMIT
  if (error?.message === 'Database error saving new user') {
    return 'Could not create the account. Check that the display name is 1 to 40 characters and try again.'
  }
  if (error?.name === 'AuthRetryableFetchError' || error?.status === 0) {
    return 'Could not reach the server. Check your connection and try again.'
  }
  return 'Something went wrong. Try again.'
}
