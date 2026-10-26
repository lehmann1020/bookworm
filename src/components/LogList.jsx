function formatDate(iso) {
  const date = new Date(iso)
  return Number.isNaN(date.getTime()) ? '' : date.toLocaleDateString()
}

// "Everyone's logs" for the book page: loading, error, empty and list states.
export default function LogList({ logs, limit, loading, error, retry }) {
  return (
    <section className="logs" aria-labelledby="logs-heading">
      <h2 id="logs-heading">Everyone&apos;s logs</h2>

      {loading && (
        <p className="status" role="status">
          Loading logs…
        </p>
      )}

      {error && (
        <div className="status error" role="alert">
          <p>{error}</p>
          <button type="button" className="btn" onClick={retry}>
            Retry
          </button>
        </div>
      )}

      {!loading && !error && logs.length === 0 && (
        <p className="status">No logs yet.</p>
      )}

      {logs.length > 0 && (
        <ul className="log-list">
          {logs.map((log) => (
            <li key={log.id} className="log">
              <div className="log-head">
                <strong>{log.name}</strong>
                <time dateTime={log.createdAt}>{formatDate(log.createdAt)}</time>
                {log.rating && (
                  <span className="log-rating">
                    <span aria-hidden="true">{'★'.repeat(log.rating)}</span>
                    <span className="visually-hidden">
                      Rated {log.rating} out of 5
                    </span>
                  </span>
                )}
              </div>
              <p className="log-body">{log.body}</p>
            </li>
          ))}
        </ul>
      )}

      {limit > 0 && logs.length === limit && (
        <p className="status">Showing the {limit} newest logs.</p>
      )}
    </section>
  )
}
