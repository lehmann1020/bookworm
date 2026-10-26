import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../state/AuthContext'

// Signed-in readers only. Waits for the session check before redirecting.
export default function RequireAuth() {
  const { user, loading } = useAuth()
  if (loading) return <p>Loading...</p>
  if (!user) return <Navigate to="/login" replace />
  return <Outlet />
}
