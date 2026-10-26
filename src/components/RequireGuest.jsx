import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../state/AuthContext'
import { safeDestination } from '../state/authHelpers'

// Signed-out visitors only. Waits for the session check before redirecting.
// A signed-in visitor goes to the page they were heading for, or the library;
// the login page uses the same destination, so the two never disagree.
export default function RequireGuest() {
  const { user, loading } = useAuth()
  const location = useLocation()
  if (loading) {
    return (
      <p className="status" role="status">
        Loading…
      </p>
    )
  }
  if (user) {
    return <Navigate to={safeDestination(location.state?.from)} replace />
  }
  return <Outlet />
}
