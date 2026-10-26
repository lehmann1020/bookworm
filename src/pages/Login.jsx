import { useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import FormField from '../components/FormField'
import { authMessage } from '../services/authErrors'
import { useAuth } from '../state/AuthContext'
import { focusSoon, safeDestination } from '../state/authHelpers'

const EMAIL_SHAPE = /^\S+@\S+\.\S+$/

export default function Login() {
  const { signIn } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const pending = useRef(false)

  async function submit(event) {
    event.preventDefault()
    if (pending.current) return

    const found = {}
    if (!EMAIL_SHAPE.test(email.trim())) found.email = 'Enter a valid email address.'
    if (!password) found.password = 'Enter your password.'
    setFormError('')
    setErrors(found)
    const first = ['email', 'password'].find((key) => found[key])
    if (first) {
      focusSoon(`login-${first}`)
      return
    }

    pending.current = true
    setSubmitting(true)
    const { error } = await signIn(email.trim(), password)
    if (error) {
      setFormError(authMessage(error))
      focusSoon('form-error')
      pending.current = false
      setSubmitting(false)
      return
    }
    navigate(safeDestination(location.state?.from), { replace: true })
  }

  return (
    <main className="page">
      <h1>Log in</h1>
      <form className="auth-form" onSubmit={submit} noValidate>
        <FormField
          id="login-email"
          label="Email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={setEmail}
          error={errors.email}
        />
        <FormField
          id="login-password"
          label="Password"
          isPassword
          autoComplete="current-password"
          value={password}
          onChange={setPassword}
          error={errors.password}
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
          {submitting ? 'Logging in…' : 'Log in'}
        </button>
      </form>
      <p className="auth-switch">
        Need an account?{' '}
        <Link to="/signup" state={location.state}>
          Sign up
        </Link>
      </p>
    </main>
  )
}
