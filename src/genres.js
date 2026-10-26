// The one list of genres: URL slug (what the books function accepts) and the
// name shown to readers.
export const GENRES = [
  { slug: 'adventure', name: 'Adventure' },
  { slug: 'technology', name: 'Technology' },
  { slug: 'horror', name: 'Horror' },
  { slug: 'scifi', name: 'Sci-Fi' },
  { slug: 'fiction', name: 'Fiction' },
  { slug: 'nonfiction', name: 'Non-Fiction' },
]

// Lowercases the slug, then looks it up. Anything that is not one of the six
// (including "constructor" or "__proto__") returns undefined.
export function findGenre(slug) {
  if (typeof slug !== 'string') return undefined
  const key = slug.toLowerCase()
  return GENRES.find((genre) => genre.slug === key)
}
