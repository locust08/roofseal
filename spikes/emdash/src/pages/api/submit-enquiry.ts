import type { APIRoute } from "astro";
import { env } from "cloudflare:workers";

const reply = (status: number) => new Response(null, { status, headers: { "Cache-Control": "no-store" } });

export const POST: APIRoute = async ({ request, url }) => {
  // Neither Astro nor EmDash checks Origin for a JSON POST outside /_emdash.
  if (request.headers.get("origin") !== url.origin) return reply(403);
  if (request.headers.get("content-type")?.split(";")[0].trim() !== "application/json") return reply(415);
  const { reference, name } = await request.json<{ reference: string; name: string }>();
  // Spike only: trusts a test header so each test gets its own bucket. Replaced before deploying.
  const ip = request.headers.get("x-spike-ip") ?? "shared";
  const slot = await env.DB.prepare(
    "INSERT INTO rf_enquiry_limits (key, count) VALUES (?, 1) ON CONFLICT(key) DO UPDATE SET count = count + 1 WHERE count < 5 RETURNING key",
  ).bind(ip).first();
  if (!slot) return reply(429);
  await env.DB.prepare("INSERT INTO rf_enquiries (reference, name, created_at) VALUES (?, ?, ?)")
    .bind(reference, name, new Date().toISOString())
    .run();
  return reply(201);
};
