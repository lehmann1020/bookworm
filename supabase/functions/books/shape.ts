// Converts Google's payload into the small shapes the UI uses.
// Every field from Google is treated as possibly missing or the wrong type.

import { type FictionFilter, HttpError, MAX_PAGE, PAGE_SIZE } from "./validate.ts";

export type BookSummary = {
  id: string;
  title: string;
  authors: string[];
  cover: string | null;
};

export type BookList = { items: BookSummary[]; page: number; hasMore: boolean };

export type BookDetail = BookSummary & {
  description: string | null;
  publishedDate: string | null;
  pageCount: number | null;
};

type Json = Record<string, unknown>;

const LIST_COVER_SIZES = ["thumbnail", "smallThumbnail"];
const DETAIL_COVER_SIZES = [
  "extraLarge",
  "large",
  "medium",
  "small",
  "thumbnail",
  "smallThumbnail",
];

function asObject(value: unknown): Json {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as Json)
    : {};
}

function asText(value: unknown): string | null {
  return typeof value === "string" && value.trim() !== "" ? value.trim() : null;
}

function stringList(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((a): a is string => typeof a === "string" && a.trim() !== "")
    : [];
}

function cover(imageLinks: unknown, sizes: string[]): string | null {
  const links = asObject(imageLinks);
  for (const size of sizes) {
    const url = asText(links[size]);
    if (url) return url.replace(/^http:\/\//i, "https://");
  }
  return null;
}

const ENTITIES: Record<string, string> = {
  "&amp;": "&",
  "&lt;": "<",
  "&gt;": ">",
  "&quot;": '"',
  "&#39;": "'",
  "&apos;": "'",
  "&nbsp;": " ",
};

function plainText(html: unknown): string | null {
  const text = asText(html);
  if (!text) return null;
  const stripped = text
    .replace(/<\s*br\s*\/?>/gi, "\n")
    .replace(/<\/\s*p\s*>/gi, "\n\n")
    .replace(/<[^>]*>/g, "")
    .replace(/&(amp|lt|gt|quot|#39|apos|nbsp);/g, (m) => ENTITIES[m])
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  return stripped === "" ? null : stripped;
}

function summary(item: Json, sizes: string[]): BookSummary {
  const info = asObject(item.volumeInfo);
  return {
    id: item.id as string,
    title: asText(info.title) ?? "Untitled",
    authors: stringList(info.authors),
    cover: cover(info.imageLinks, sizes),
  };
}

// Case-, accent- and apostrophe-insensitive: "Pokemon" matches "Pokémon" and
// a straight ' matches a curly ’.
function normalize(text: string): string {
  return text
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .replace(/[‘’‛ʼ′`]/g, "'")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

function titleMatches(item: Json, filter: string): boolean {
  const title = asText(asObject(item.volumeInfo).title);
  return title !== null && normalize(title).includes(filter);
}

// "Juvenile Fiction" and "Fiction / Fantasy" count; "Juvenile Nonfiction"
// and "Non-Fiction" don't.
function isFictionCategory(category: string): boolean {
  const flat = normalize(category).replace(/[\s-]/g, "");
  return flat.includes("fiction") && !flat.includes("nonfiction");
}

// Fiction keeps a book only if a category says fiction; Non-Fiction drops a
// book if a category says fiction. Books with no categories are kept.
function fictionMatches(item: Json, filter: FictionFilter): boolean {
  const categories = stringList(asObject(item.volumeInfo).categories);
  if (categories.length === 0) return true;
  const fiction = categories.some(isFictionCategory);
  return filter === "fiction" ? fiction : !fiction;
}

export type ListFilters = { titleFilter?: string; fictionFilter?: FictionFilter };

// hasMore is decided from Google's raw page, before any filter, so Load more
// keeps moving even when a filtered page comes back empty.
export function shapeList(
  data: unknown,
  page: number,
  { titleFilter, fictionFilter }: ListFilters = {},
): BookList {
  const raw = asObject(data).items;
  const rawItems = Array.isArray(raw) ? raw : [];
  const filter = titleFilter ? normalize(titleFilter) : null;

  const seen = new Set<string>();
  const items: BookSummary[] = [];
  for (const entry of rawItems) {
    const item = asObject(entry);
    if (typeof item.id !== "string" || seen.has(item.id)) continue;
    if (filter && !titleMatches(item, filter)) continue;
    if (fictionFilter && !fictionMatches(item, fictionFilter)) continue;
    seen.add(item.id);
    items.push(summary(item, LIST_COVER_SIZES));
  }

  return {
    items,
    page,
    hasMore: rawItems.length === PAGE_SIZE && page < MAX_PAGE,
  };
}

export function shapeBook(data: unknown): BookDetail {
  const item = asObject(data);
  if (typeof item.id !== "string" || !item.volumeInfo) {
    throw new HttpError(404, "NOT_FOUND", "Book not found.");
  }
  const info = asObject(item.volumeInfo);
  const pageCount = info.pageCount;
  return {
    ...summary(item, DETAIL_COVER_SIZES),
    description: plainText(info.description),
    publishedDate: asText(info.publishedDate),
    pageCount: typeof pageCount === "number" && pageCount > 0 ? pageCount : null,
  };
}
