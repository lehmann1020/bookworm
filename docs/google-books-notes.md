# Google Books API notes

I used books-api-explorer for these checks. It is not allowed to see my API key, so every request was sent with no key and came back 429. I checked the live searches in my own terminal.

Date: 2026-10-25. No API key used.

## Status: BLOCKED, nothing verified live

All 6 keyless requests (via WebFetch) returned HTTP 429 Too Many Requests, body not retrievable. Keyless calls from the shared fetch tool IP share a tiny anonymous quota. I stopped rather than hammer the API. Everything marked "(unverified)" below is from general knowledge of the API and must be re-tested (for example with curl from the user's machine or `supabase functions serve`).

Requests attempted (all 429):
- https://www.googleapis.com/books/v1/volumes?q=Dune&maxResults=5
- https://www.googleapis.com/books/v1/volumes?q=intitle:Dune&maxResults=5
- https://www.googleapis.com/books/v1/volumes?q=intitle:%22The%20Hobbit%22&maxResults=5
- https://www.googleapis.com/books/v1/volumes?q=intitle:Dune&maxResults=50
- https://www.googleapis.com/books/v1/volumes?q=intitle:Dune&startIndex=5000&maxResults=10
- https://www.googleapis.com/books/v1/volumes/zzzzNOTAREALID

## 1. Title search
Finding (verified): keyless 429 is real and quick. (unverified) `intitle:Dune` restricts matches to title; plain `Dune` also matches authors/descriptions.
Recommendation: use `q=intitle:<term>`, URL-encode with `encodeURIComponent`. Handle 429 explicitly.

## 2. Multi-word titles
Finding (unverified): `intitle:"The Hobbit"` (quoted, encoded %22) matches the phrase; unquoted `intitle:The Hobbit` only applies intitle to the first word.
Recommendation: wrap the user term in quotes after stripping existing `"` characters.

## 3. Genres
Finding (unverified): `subject:` is fuzzy matching on categories. Combine as `intitle:"x"+subject:horror`. Hyphenated Sci-Fi / Non-Fiction are risky; try `subject:"science fiction"` and `subject:nonfiction` and compare.
Recommendation: map the six genres to explicit subject strings in the function; test each.

## 4. Paging
Finding (unverified): `startIndex` is 0-based, `maxResults` max 40 (above 40 returns 400). Next page: startIndex += maxResults.
Recommendation: validate maxResults 1-40 and page >= 0 yourself; clamp to avoid upstream 400.

## 5. Past the end
Finding (unverified): `items` key is omitted when empty; `totalItems` is an unreliable estimate that can change between pages.
Recommendation: treat missing `items` as []. Show Load More only if the last page returned a full page; do not trust totalItems.

## 6. Single volume
Finding (unverified): `/volumes/{id}` returns volumeInfo with description (often HTML), imageLinks (thumbnail often `http://`), authors, pageCount, publishedDate, categories. Fields may be missing.
Recommendation: upgrade `http://` to `https://`, strip HTML from description, default missing fields to null.

## 7. Nonexistent id
Finding (unverified): 404 with body `{"error":{"code":404,"message":...,"errors":[{reason:"notFound"}]}}`.
Recommendation: map to a 404 of your own.

## Open questions
- Retest everything above from a non-shared IP.
- Does anonymous usage need a key for sustained use (quota)? Plan on the key in Supabase secrets.
- Exact subject strings for Sci-Fi and Non-Fiction.
