// The only code that talks to Google Books and the only code that reads the key.
// The full URL contains the key, so it is never logged or put in an error.

import { HttpError, PAGE_SIZE } from "./validate.ts";

const BASE_URL = "https://www.googleapis.com/books/v1/volumes";
const TIMEOUT_MS = 8000;
const RETRY_DELAY_MS = 1000;

const LIST_FIELDS = "items(id,volumeInfo(title,authors,imageLinks,categories))";
const BOOK_FIELDS =
  "id,volumeInfo(title,authors,description,imageLinks,publishedDate,pageCount)";

export type GoogleResult = { upstreamStatus: number; data: unknown };

function apiKey(): string {
  const key = Deno.env.get("GOOGLE_BOOKS_API_KEY");
  if (!key) {
    throw new HttpError(500, "CONFIG_ERROR", "The book service is not configured.");
  }
  return key;
}

async function fetchOnce(url: string): Promise<Response> {
  try {
    return await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS) });
  } catch (err) {
    if (err instanceof DOMException && err.name === "TimeoutError") {
      throw new HttpError(504, "UPSTREAM_TIMEOUT", "Google Books took too long to respond.");
    }
    throw new HttpError(502, "UPSTREAM_ERROR", "Could not reach Google Books.");
  }
}

type CallOptions = {
  // Statuses that get one retry after RETRY_DELAY_MS. Timeouts never retry.
  shouldRetry: (status: number) => boolean;
  // Statuses (after any retry) that mean the book does not exist.
  notFoundStatuses: number[];
};

async function callGoogle(
  path: string,
  params: URLSearchParams,
  { shouldRetry, notFoundStatuses }: CallOptions,
): Promise<GoogleResult> {
  params.set("key", apiKey());
  const url = `${BASE_URL}${path}?${params}`;

  let res = await fetchOnce(url);
  if (shouldRetry(res.status)) {
    await res.body?.cancel();
    await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
    res = await fetchOnce(url);
  }

  if (res.status === 429) {
    await res.body?.cancel();
    throw new HttpError(429, "RATE_LIMITED", "Too many requests. Try again shortly.");
  }
  if (notFoundStatuses.includes(res.status)) {
    await res.body?.cancel();
    throw new HttpError(404, "NOT_FOUND", "Book not found.");
  }
  if (!res.ok) {
    await res.body?.cancel();
    throw new HttpError(502, "UPSTREAM_ERROR", "Google Books is unavailable right now.");
  }

  try {
    return { upstreamStatus: res.status, data: await res.json() };
  } catch {
    throw new HttpError(502, "UPSTREAM_ERROR", "Google Books sent an unreadable response.");
  }
}

export function fetchList(q: string, page: number): Promise<GoogleResult> {
  const params = new URLSearchParams({
    q,
    startIndex: String((page - 1) * PAGE_SIZE),
    maxResults: String(PAGE_SIZE),
    printType: "books",
    fields: LIST_FIELDS,
  });
  // A 5xx on a list is usually a brief Google failure; if the retry also
  // fails it stays a 502, never "Book not found".
  return callGoogle("", params, {
    shouldRetry: (status) => status === 429 || status >= 500,
    notFoundStatuses: [404],
  });
}

export function fetchBook(id: string): Promise<GoogleResult> {
  const params = new URLSearchParams({ fields: BOOK_FIELDS });
  // Google answers an unknown volume id with 503, but a brief outage is also
  // 503, so retry once: a real book usually loads, a missing id fails twice.
  return callGoogle(`/${encodeURIComponent(id)}`, params, {
    shouldRetry: (status) => status === 429 || status === 503,
    notFoundStatuses: [404, 503],
  });
}
