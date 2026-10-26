import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../state/AuthContext'

export default function NavBar() {
  const { user, loading, displayName, signOut } = useAuth()
  const navigate = useNavigate()

  async function logOut() {
    await signOut()
    navigate('/')
  }

  return (
    <nav className="nav" aria-label="Main">
      <Link className="nav-brand" to="/">
        BookWorm
      </Link>
      <ul className="nav-list">
        <li>
          <NavLink to="/" end>
            Home
          </NavLink>
        </li>
        <li>
          <NavLink to="/search">Search</NavLink>
        </li>
      </ul>
      {/* Reserved space while the session loads, so Log in never flashes. */}
      <ul className="nav-list nav-auth">
        {!loading && !user && (
          <>
            <li>
              <NavLink to="/login">Log in</NavLink>
            </li>
            <li>
              <NavLink to="/signup">Sign up</NavLink>
            </li>
          </>
        )}
        {!loading && user && (
          <>
            <li>
              <NavLink to="/library">My Library</NavLink>
            </li>
            {displayName && (
              <li>
                <span className="nav-name">{displayName}</span>
              </li>
            )}
            <li>
              <button type="button" className="nav-button" onClick={logOut}>
                Log out
              </button>
            </li>
          </>
        )}
      </ul>
    </nav>
  )
}
