import { useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import FormField from '../components/FormField'
import { authMessage } from '../services/authErrors'
import { useAuth } from '../state/AuthContext'
import { focusSoon, safeDestination } from '../state/authHelpers'

const EMAIL_SHAPE = /^\S+@\S+\.\S+$/
const NAME_MAX = 40

export default function Signup() {
  const { signUp } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [name, setName] = useState('')
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [notice, setNotice] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const pending = useRef(false)

  async function submit(event) {
    event.preventDefault()
    if (pending.current) return

    const displayName = name.trim()
    const found = {}
    if (!EMAIL_SHAPE.test(email.trim())) found.email = 'Enter a valid email address.'
    if (!password) found.password = 'Enter a password.'
    if (!confirm) found.confirm = 'Confirm your password.'
    else if (password && confirm !== password) found.confirm = 'Passwords do not match.'
    if (displayName.length === 0) found.name = 'Enter a display name.'
    else if (displayName.length > NAME_MAX) {
      found.name = `Display name must be ${NAME_MAX} characters or fewer.`
    }
    setFormError('')
    setErrors(found)
    const first = ['email', 'password', 'confirm', 'name'].find((key) => found[key])
    if (first) {
      focusSoon(`signup-${first}`)
      return
    }

    pending.current = true
    setSubmitting(true)
    const { error, needsConfirmation } = await signUp(email.trim(), password, displayName)
    if (error) {
      setFormError(authMessage(error))
      focusSoon('form-error')
      pending.current = false
      setSubmitting(false)
      return
    }
    if (needsConfirmation) {
      // Not signed in: no session yet. Clear the passwords and tell the reader.
      setPassword('')
      setConfirm('')
      setNotice('Check your email to finish signing up.')
      focusSoon('signup-notice')
      pending.current = false
      setSubmitting(false)
      return
    }
    navigate(safeDestination(location.state?.from), { replace: true })
  }

  if (notice) {
    return (
      <main className="page">
        <h1>Sign up</h1>
        <div
          id="signup-notice"
          className="status form-message"
          role="status"
          tabIndex={-1}
        >
          {notice}
        </div>
        <p className="auth-switch">
          <Link to="/login" state={location.state}>
            Back to log in
          </Link>
        </p>
      </main>
    )
  }

  return (
    <main className="page">
      <h1>Sign up</h1>
      <form className="auth-form" onSubmit={submit} noValidate>
        <FormField
          id="signup-email"
          label="Email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={setEmail}
          error={errors.email}
        />
        <FormField
          id="signup-password"
          label="Password"
          isPassword
          autoComplete="new-password"
          value={password}
          onChange={setPassword}
          error={errors.password}
        />
        <FormField
          id="signup-confirm"
          label="Confirm password"
          isPassword
          autoComplete="new-password"
          value={confirm}
          onChange={setConfirm}
          error={errors.confirm}
        />
        <FormField
          id="signup-name"
          label="Display name"
          autoComplete="nickname"
          value={name}
          onChange={setName}
          error={errors.name}
        />
        {formError && (
          <div
            id="form-error"
            className="status error form-message"
            role="alert"
            tabIndex={-1}
          >
            {formError}
          </div>
        )}
        <button type="submit" className="btn" disabled={submitting}>
          {submitting ? 'Signing up…' : 'Sign up'}
        </button>
      </form>
      <p className="auth-switch">
        Already have an account?{' '}
        <Link to="/login" state={location.state}>
          Log in
        </Link>
      </p>
    </main>
  )
}
