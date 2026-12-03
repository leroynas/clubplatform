import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type Club = { id: string; slug: string; name: string; sport: string };

/**
 * Huidige gebruiker + zijn club. Leest via RLS, dus een gebruiker kan alleen
 * een club terugkrijgen waar hij lid van is.
 */
export const getSession = cache(async () => {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data, error } = await supabase
    .from("memberships")
    .select("role, display_name, clubs(id, slug, name, sport)")
    .eq("user_id", user.id)
    .limit(1)
    .maybeSingle();
  if (error || !data) redirect("/login?error=geen-club");

  const club = data.clubs as unknown as Club;
  return {
    supabase,
    user,
    club,
    role: data.role as "beheerder" | "vrijwilliger",
    displayName: data.display_name as string,
  };
});
