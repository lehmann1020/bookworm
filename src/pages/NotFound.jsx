import { Link } from 'react-router-dom'

export default function NotFound() {
  return (
    <main className="page">
      <h1>Page not found</h1>
      <p className="status">We could not find that page.</p>
      <p className="status">
        <Link className="btn btn-link" to="/">
          Back to Home
        </Link>
      </p>
    </main>
  )
}
