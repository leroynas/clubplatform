import { timingSafeEqual } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";
import { syncClub } from "@/lib/mail/sync";

export const maxDuration = 300;

// Door Vercel Cron aangeroepen (Authorization: Bearer $CRON_SECRET).
// Synchroniseert per club; elke club wordt apart afgehandeld.
export async function GET(request: Request) {
  const expected = `Bearer ${process.env.CRON_SECRET ?? ""}`;
  const got = request.headers.get("authorization") ?? "";
  if (!process.env.CRON_SECRET || got.length !== expected.length || !timingSafeEqual(Buffer.from(got), Buffer.from(expected))) {
    return new Response("Unauthorized", { status: 401 });
  }
  const admin = createAdminClient();
  const { data: clubs } = await admin.from("clubs").select("id, slug");
  const results: Record<string, unknown> = {};
  for (const c of clubs ?? []) {
    try {
      results[c.slug] = await syncClub(admin, c.id);
    } catch (err) {
      console.error(`cron sync ${c.slug} mislukt`, err);
      results[c.slug] = { error: true };
    }
  }
  return Response.json(results);
}
