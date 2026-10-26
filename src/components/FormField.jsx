import { useState } from 'react'

function EyeIcon({ off }) {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z" />
      <circle cx="12" cy="12" r="3" />
      {off && <path d="M3 3l18 18" />}
    </svg>
  )
}

// A labelled input with its error message. Set isPassword for the show/hide
// eye. The error is linked to the input and announced.
export default function FormField({
  id,
  label,
  value,
  onChange,
  error,
  type = 'text',
  isPassword = false,
  autoComplete,
}) {
  const [shown, setShown] = useState(false)
  const errorId = `${id}-error`

  const input = (
    <input
      id={id}
      name={id}
      className="text-input"
      type={isPassword ? (shown ? 'text' : 'password') : type}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      autoComplete={autoComplete}
      aria-invalid={error ? 'true' : undefined}
      aria-describedby={error ? errorId : undefined}
    />
  )

  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {isPassword ? (
        <div className="password-wrap">
          {input}
          <button
            type="button"
            className="password-toggle"
            onClick={() => setShown((s) => !s)}
            aria-pressed={shown}
            aria-label={shown ? 'Hide password' : 'Show password'}
          >
            <EyeIcon off={shown} />
          </button>
        </div>
      ) : (
        input
      )}
      {error && (
        <p id={errorId} className="field-error" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}
