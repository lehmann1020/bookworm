import BookGrid from '../components/BookGrid'
import useBookList from '../hooks/useBookList'
import { getHome } from '../services/booksApi'

export default function Home() {
  const list = useBookList((page) => getHome(page), [])

  return (
    <main className="page">
      <h1>Home</h1>
      <h2 className="subtitle">Technology books</h2>
      <BookGrid list={list} emptyMessage="No technology books found." />
    </main>
  )
}
