import { Link, useParams } from 'react-router-dom'
import BookGrid from '../components/BookGrid'
import { GENRES, findGenre } from '../genres'
import useBookList from '../hooks/useBookList'
import { getGenre } from '../services/booksApi'
import NotFound from './NotFound'

export default function Genre() {
  const { genre: rawSlug } = useParams()
  const genre = findGenre(rawSlug)
  // Normalized slug: /genre/Horror and /genre/horror behave the same.
  const slug = genre?.slug

  // Called before the early return. Unknown genres never fetch.
  const list = useBookList((page) => getGenre(slug, page), [slug], Boolean(genre))

  if (!genre) return <NotFound />

  return (
    <main className="page">
      <h1>{genre.name}</h1>
      <nav aria-label="Genres">
        <ul className="genre-chips">
          {GENRES.map((item) => (
            <li key={item.slug}>
              <Link
                className="chip"
                to={`/genre/${item.slug}`}
                aria-current={item.slug === slug ? 'page' : undefined}
              >
                {item.name}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <BookGrid list={list} emptyMessage={`No ${genre.name} books found.`} />
    </main>
  )
}
