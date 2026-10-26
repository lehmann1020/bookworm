import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../state/AuthContext'

// Signed-out visitors only. Waits for the session check before redirecting.
export default function RequireGuest() {
  const { user, loading } = useAuth()
  if (loading) return <p>Loading...</p>
  if (user) return <Navigate to="/library" replace />
  return <Outlet />
}
