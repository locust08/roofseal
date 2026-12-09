import type { APIRoute } from "astro";
import { env } from "cloudflare:workers";
import { enquiryClientAddress } from "../../../../../src/enquiries/client-address";
import { publicOrigin } from "../../lib/public-origin";

const reply = (status: number) => new Response(null, { status, headers: { "Cache-Control": "no-store" } });

export const POST: APIRoute = async ({ request, url }) => {
  // Deployed behind a proxy the Worker sees its workers.dev host, so the public origin is configured.
  const vars = env as unknown as Record<string, string | undefined>;
  const publicUrl = vars.EMDASH_SITE_URL;
  const expected = publicOrigin(publicUrl, url.origin, import.meta.env.DEV);
  if (!expected) return reply(503);
  // Neither Astro nor EmDash checks Origin for a JSON POST outside /_emdash.
  if (request.headers.get("origin") !== expected) return reply(403);
  if (request.headers.get("content-type")?.split(";")[0].trim() !== "application/json") return reply(415);
  const { reference, name } = await request.json<{ reference: string; name: string }>();
  // Deployed: only the signed proxy address, with no header fallback, so a broken signature
  // shows up as the "shared" bucket. Local tests: a test header.
  const ip = import.meta.env.DEV && !publicUrl
    ? (request.headers.get("x-spike-ip") ?? "shared")
    : enquiryClientAddress(request, { ...vars, ENQUIRY_IP_HEADER: undefined });
  const slot = await env.DB.prepare(
    "INSERT INTO rf_enquiry_limits (key, count) VALUES (?, 1) ON CONFLICT(key) DO UPDATE SET count = count + 1 WHERE count < 5 RETURNING key",
  ).bind(ip).first();
  if (!slot) return reply(429);
  await env.DB.prepare("INSERT INTO rf_enquiries (reference, name, created_at) VALUES (?, ?, ?)")
    .bind(reference, name, new Date().toISOString())
    .run();
  return reply(201);
};
