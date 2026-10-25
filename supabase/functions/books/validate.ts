// Turns an untrusted request body into a checked request. Anything invalid
// throws an HttpError(400) so Google is never called with bad input.

export class HttpError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
  ) {
    super(message);
  }
}

// Plain words, per the Decisions section in CLAUDE.md (subject: returned 0 results).
export const GENRE_QUERIES = {
  adventure: "adventure",
  technology: "technology",
  horror: "horror",
  scifi: '"science fiction"',
  fiction: "fiction",
  nonfiction: "nonfiction",
} as const;

export type Genre = keyof typeof GENRE_QUERIES;

export const PAGE_SIZE = 20;
export const MAX_PAGE = 24;
const MAX_QUERY_LENGTH = 100;
const ID_PATTERN = /^[A-Za-z0-9_-]{1,40}$/;

// Plain "fiction" also matches "non-fiction" (Google splits the hyphen), so
// these two genres get a category check in shapeList.
export type FictionFilter = "fiction" | "nonfiction";

export type BooksRequest =
  | {
    action: "list";
    q: string;
    page: number;
    label: "home" | "genre" | "search";
    // Search only: results whose title doesn't contain this are dropped.
    titleFilter?: string;
    // Fiction / Non-Fiction only: results are checked against their categories.
    fictionFilter?: FictionFilter;
  }
  | { action: "book"; id: string };

function bad(code: string, message: string): never {
  throw new HttpError(400, code, message);
}

function checkPage(value: unknown): number {
  if (
    typeof value !== "number" || !Number.isInteger(value) || value < 1 ||
    value > MAX_PAGE
  ) {
    bad("INVALID_PAGE", `page must be a whole number from 1 to ${MAX_PAGE}.`);
  }
  return value;
}

function checkQuery(value: unknown): string {
  if (typeof value !== "string") bad("INVALID_QUERY", "Enter a title to search for.");
  if (value.length > MAX_QUERY_LENGTH * 2) {
    bad("INVALID_QUERY", `Search must be ${MAX_QUERY_LENGTH} characters or fewer.`);
  }
  // Quotes would break out of the "..." phrase; control chars have no use here.
  const cleaned = value
    // deno-lint-ignore no-control-regex
    .replace(/["\u0000-\u001F\u007F]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (cleaned.length === 0) bad("INVALID_QUERY", "Enter a title to search for.");
  if (cleaned.length > MAX_QUERY_LENGTH) {
    bad("INVALID_QUERY", `Search must be ${MAX_QUERY_LENGTH} characters or fewer.`);
  }
  return cleaned;
}

export function parseRequest(body: unknown): BooksRequest {
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    bad("INVALID_BODY", "Request body must be a JSON object.");
  }
  const input = body as Record<string, unknown>;

  switch (input.action) {
    case "home":
      return {
        action: "list",
        label: "home",
        q: GENRE_QUERIES.technology,
        page: checkPage(input.page),
      };
    case "genre": {
      const genre = input.genre;
      if (typeof genre !== "string" || !Object.hasOwn(GENRE_QUERIES, genre)) {
        bad("INVALID_GENRE", "Unknown genre.");
      }
      return {
        action: "list",
        label: "genre",
        q: GENRE_QUERIES[genre as Genre],
        page: checkPage(input.page),
        fictionFilter: genre === "fiction" || genre === "nonfiction"
          ? genre
          : undefined,
      };
    }
    case "search": {
      // intitle: returns 0 results, so Google gets the plain phrase and
      // shapeList keeps only titles that contain it.
      const term = checkQuery(input.q);
      return {
        action: "list",
        label: "search",
        q: `"${term}"`,
        page: checkPage(input.page),
        titleFilter: term,
      };
    }
    case "book": {
      const id = input.id;
      if (typeof id !== "string" || !ID_PATTERN.test(id)) {
        bad("INVALID_ID", "Invalid book id.");
      }
      return { action: "book", id };
    }
    default:
      bad("INVALID_ACTION", "action must be home, genre, search, or book.");
  }
}
