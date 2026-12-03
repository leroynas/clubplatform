// Handmatige sync van alle clubs (zelfde code als de knop en de cron).
import { createClient } from "@supabase/supabase-js";
import { syncClub } from "../src/lib/mail/sync";

const admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, {
  auth: { persistSession: false },
});
const { data: clubs } = await admin.from("clubs").select("id, name");
for (const c of clubs ?? []) {
  const t0 = Date.now();
  const r = await syncClub(admin, c.id);
  console.log(`${c.name}: ${r.fetched} opgehaald, ${r.analyzed} geanalyseerd (${((Date.now() - t0) / 1000).toFixed(0)}s)`);
}
