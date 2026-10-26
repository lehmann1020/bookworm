import { Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import RequireAuth from './components/RequireAuth'
import RequireGuest from './components/RequireGuest'
import Book from './pages/Book'
import Genre from './pages/Genre'
import Home from './pages/Home'
import Library from './pages/Library'
import Login from './pages/Login'
import NotFound from './pages/NotFound'
import Search from './pages/Search'
import Signup from './pages/Signup'

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Home />} />
        <Route path="/search" element={<Search />} />
        <Route path="/genre/:genre" element={<Genre />} />
        <Route path="/books/:id" element={<Book />} />
        <Route element={<RequireAuth />}>
          <Route path="/library" element={<Library />} />
        </Route>
        <Route element={<RequireGuest />}>
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
        </Route>
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}
