import type { APIRoute } from "astro";
import { env } from "cloudflare:workers";
import { enquiryClientAddress } from "../../../../../src/enquiries/client-address";

const reply = (status: number) => new Response(null, { status, headers: { "Cache-Control": "no-store" } });

export const POST: APIRoute = async ({ request, url }) => {
  // Deployed behind a proxy the Worker sees its workers.dev host, so the public origin is configured.
  const vars = env as unknown as Record<string, string | undefined>;
  const publicUrl = vars.EMDASH_SITE_URL;
  // Neither Astro nor EmDash checks Origin for a JSON POST outside /_emdash.
  if (request.headers.get("origin") !== (publicUrl ?? url.origin)) return reply(403);
  if (request.headers.get("content-type")?.split(";")[0].trim() !== "application/json") return reply(415);
  const { reference, name } = await request.json<{ reference: string; name: string }>();
  // Deployed: only the signed proxy address or Cloudflare's header. Local tests: a test header.
  const ip = publicUrl
    ? enquiryClientAddress(request, { ...vars, ENQUIRY_IP_HEADER: "CF-Connecting-IP" })
    : (request.headers.get("x-spike-ip") ?? "shared");
  const slot = await env.DB.prepare(
    "INSERT INTO rf_enquiry_limits (key, count) VALUES (?, 1) ON CONFLICT(key) DO UPDATE SET count = count + 1 WHERE count < 5 RETURNING key",
  ).bind(ip).first();
  if (!slot) return reply(429);
  await env.DB.prepare("INSERT INTO rf_enquiries (reference, name, created_at) VALUES (?, ?, ?)")
    .bind(reference, name, new Date().toISOString())
    .run();
  return reply(201);
};
