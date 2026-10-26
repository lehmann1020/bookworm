import { Navigate, useParams } from 'react-router-dom'

const GENRES = ['adventure', 'technology', 'horror', 'scifi', 'fiction', 'nonfiction']

export default function Genre() {
  const { genre } = useParams()
  if (!GENRES.includes(genre)) return <Navigate to="/not-found" replace />
  return <h1>Genre (placeholder): {genre}</h1>
}
