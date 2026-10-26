import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import BookGrid from '../components/BookGrid'
import useBookList from '../hooks/useBookList'
import { searchBooks } from '../services/booksApi'

const MAX_LENGTH = 100
const EMPTY_MESSAGE = 'Enter a title to search for.'
const LONG_MESSAGE = `Search must be ${MAX_LENGTH} characters or fewer.`

// Keyed by the current term in the page, so it remounts (and clears its own
// error) whenever the address changes, including Back and Forward.
function SearchForm({ initial, urlError, onSearch }) {
  const [value, setValue] = useState(initial)
  const [error, setError] = useState('')
  const message = error || urlError

  function submit(event) {
    event.preventDefault()
    const term = value.trim().replace(/\s+/g, ' ')
    if (term === '') {
      setError(EMPTY_MESSAGE)
    } else if (term.length > MAX_LENGTH) {
      setError(LONG_MESSAGE)
    } else {
      setError('')
      onSearch(term)
    }
  }

  return (
    <form className="search-form" onSubmit={submit} noValidate>
      <label htmlFor="search-q">Book title</label>
      <div className="search-row">
        <input
          id="search-q"
          name="q"
          type="search"
          className="search-input"
          placeholder="Type a title"
          autoComplete="off"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          aria-invalid={message ? 'true' : undefined}
          aria-describedby={message ? 'search-error' : undefined}
        />
        <button type="submit" className="btn">
          Search
        </button>
      </div>
      <p id="search-error" className="field-error" role="alert">
        {message}
      </p>
    </form>
  )
}

export default function Search() {
  const [params, setParams] = useSearchParams()
  const q = (params.get('q') ?? '').trim()
  const tooLong = q.length > MAX_LENGTH
  const enabled = q !== '' && !tooLong

  const list = useBookList((page) => searchBooks(q, page), [q], enabled)

  return (
    <main className="page">
      <h1>Search</h1>
      <SearchForm
        key={q}
        initial={q}
        urlError={tooLong ? LONG_MESSAGE : ''}
        onSearch={(term) => setParams({ q: term })}
      />
      {q === '' && <p className="status">Type a title to find books.</p>}
      {enabled && (
        <BookGrid list={list} emptyMessage={`No books found for "${q}".`} />
      )}
    </main>
  )
}
