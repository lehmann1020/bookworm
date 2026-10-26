import { Outlet } from 'react-router-dom'
import NavBar from './NavBar'

// Wraps every route: skip link, the nav bar, then the page. Pages keep their
// own <main>.
export default function Layout() {
  return (
    <>
      <a className="skip-link" href="#main">
        Skip to main content
      </a>
      <NavBar />
      <div id="main" tabIndex={-1}>
        <Outlet />
      </div>
    </>
  )
}
