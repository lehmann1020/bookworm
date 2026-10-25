// BookWorm's only route to Google Books. Anonymous-callable (verify_jwt = false),
// so every request is validated before anything goes upstream.

import { fetchBook, fetchList } from "./google.ts";
import { shapeBook, shapeList } from "./shape.ts";
import { HttpError, parseRequest } from "./validate.ts";

const MAX_BODY_BYTES = 2048;

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS_HEADERS, "Content-Type": "application/json" },
  });
}

function errorResponse(err: HttpError): Response {
  return json(err.status, { error: { code: err.code, message: err.message } });
}

async function readBody(req: Request): Promise<unknown> {
  const text = await req.text();
  if (new TextEncoder().encode(text).length > MAX_BODY_BYTES) {
    throw new HttpError(400, "INVALID_BODY", "Request body is too large.");
  }
  try {
    return JSON.parse(text);
  } catch {
    throw new HttpError(400, "INVALID_BODY", "Request body must be valid JSON.");
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }
  if (req.method !== "POST") {
    return errorResponse(new HttpError(405, "METHOD_NOT_ALLOWED", "Use POST."));
  }

  const started = Date.now();
  let action = "unknown";
  let upstreamStatus: number | null = null;

  try {
    const request = parseRequest(await readBody(req));

    if (request.action === "book") {
      action = "book";
      const result = await fetchBook(request.id);
      upstreamStatus = result.upstreamStatus;
      const book = shapeBook(result.data);
      log(action, upstreamStatus, started, "OK");
      return json(200, book);
    }

    action = request.label;
    const result = await fetchList(request.q, request.page);
    upstreamStatus = result.upstreamStatus;
    const list = shapeList(result.data, request.page, {
      titleFilter: request.titleFilter,
      fictionFilter: request.fictionFilter,
    });
    log(action, upstreamStatus, started, "OK");
    return json(200, list);
  } catch (err) {
    // Only our own HttpError messages reach the client. Anything else is
    // logged by name only, since a raw fetch error message can contain the URL.
    const httpErr = err instanceof HttpError
      ? err
      : new HttpError(500, "INTERNAL_ERROR", "Something went wrong.");
    const detail = err instanceof HttpError ? undefined : (err as Error)?.name;
    log(action, upstreamStatus, started, httpErr.code, detail);
    return errorResponse(httpErr);
  }
});

function log(
  action: string,
  upstreamStatus: number | null,
  started: number,
  code: string,
  errorName?: string,
) {
  console.log(JSON.stringify({
    action,
    upstreamStatus,
    ms: Date.now() - started,
    code,
    ...(errorName ? { errorName } : {}),
  }));
}
