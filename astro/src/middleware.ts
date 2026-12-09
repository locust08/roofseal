import { defineMiddleware } from "astro:middleware";

// EmDash sends PDFs as downloads. Catalogues open in the browser, as they do today.
export const onRequest = defineMiddleware(async (context, next) => {
  const response = await next();
  if (!context.url.pathname.startsWith("/_emdash/api/media/file/") || response.headers.get("content-type") !== "application/pdf") return response;
  const headers = new Headers(response.headers);
  headers.set("content-disposition", (headers.get("content-disposition") ?? "inline").replace(/^attachment/, "inline"));
  return new Response(response.body, { status: response.status, headers });
});
