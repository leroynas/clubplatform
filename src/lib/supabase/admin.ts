import "server-only";
import { createClient } from "@supabase/supabase-js";

/**
 * Server-rol die RLS omzeilt. Alleen gebruiken voor achtergrondwerk (mail-sync,
 * AI-analyse) en ALTIJD met een expliciete club_id die vooraf via de
 * gebruikerssessie (RLS) is gecontroleerd.
 */
export function createAdminClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SECRET_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
}
