import { useSearchParams } from 'react-router-dom'

export default function Search() {
  const [params] = useSearchParams()
  return <h1>Search (placeholder): {params.get('q') ?? ''}</h1>
}
