// Integratietest tegen de echte Supabase: kan club A bij data van club B?
// Draait alleen als .env.local + .env.accounts.local aanwezig zijn.
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { beforeAll, describe, expect, it } from "vitest";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const secret = process.env.SUPABASE_SECRET_KEY;
const ready = Boolean(url && key && secret && process.env.ZWALUWEN_PASSWORD && process.env.RIETVELD_PASSWORD);

async function login(email: string, password: string) {
  const c = createClient(url!, key!, { auth: { persistSession: false } });
  const { error } = await c.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return c;
}

describe.skipIf(!ready)("clubscheiding (RLS)", () => {
  let zwaluwen: SupabaseClient;
  let anon: SupabaseClient;
  let ids: { zwaluwen: string; rietveld: string };
  let rietveldEmailId: string;

  beforeAll(async () => {
    const admin = createClient(url!, secret!, { auth: { persistSession: false } });
    const { data: clubs } = await admin.from("clubs").select("id, slug");
    ids = Object.fromEntries(clubs!.map((c) => [c.slug, c.id])) as typeof ids;
    const { data: e } = await admin.from("emails").select("id").eq("club_id", ids.rietveld).limit(1).single();
    rietveldEmailId = e!.id;
    zwaluwen = await login(process.env.ZWALUWEN_EMAIL!, process.env.ZWALUWEN_PASSWORD!);
    anon = createClient(url!, key!, { auth: { persistSession: false } });
  });

  it("ziet alleen mail van de eigen club", async () => {
    const { data, error } = await zwaluwen.from("emails").select("club_id");
    expect(error).toBeNull();
    expect(data!.length).toBeGreaterThan(0);
    expect(new Set(data!.map((r) => r.club_id))).toEqual(new Set([ids.zwaluwen]));
  });

  it("kan een mail van de andere club niet opvragen via id", async () => {
    const { data } = await zwaluwen.from("emails").select("id").eq("id", rietveldEmailId);
    expect(data).toEqual([]);
  });

  it("ziet geen analyses, concepten, clubs of leden van de andere club", async () => {
    for (const table of ["email_analyses", "reply_drafts", "audit_log", "memberships", "mailboxes"]) {
      const { data } = await zwaluwen.from(table).select("club_id").eq("club_id", ids.rietveld);
      expect(data, table).toEqual([]);
    }
    const { data: clubs } = await zwaluwen.from("clubs").select("slug");
    expect(clubs!.map((c) => c.slug)).toEqual(["zwaluwen"]);
  });

  it("kan geen mail van de andere club wijzigen", async () => {
    const { data } = await zwaluwen
      .from("emails")
      .update({ status: "genegeerd" })
      .eq("id", rietveldEmailId)
      .select();
    expect(data ?? []).toEqual([]);
  });

  it("kan geen concept-antwoord schrijven bij de andere club", async () => {
    const { error } = await zwaluwen
      .from("reply_drafts")
      .insert({ email_id: rietveldEmailId, club_id: ids.rietveld, body: "x" });
    expect(error).not.toBeNull();
  });

  it("kan andere kolommen dan status niet wijzigen (bv. de mailtekst)", async () => {
    const { data: own } = await zwaluwen.from("emails").select("id").limit(1).single();
    const { error } = await zwaluwen.from("emails").update({ body_text: "gehackt" }).eq("id", own!.id);
    expect(error).not.toBeNull();
  });

  it("anonieme bezoeker ziet niets", async () => {
    const { data } = await anon.from("emails").select("id");
    expect(data ?? []).toEqual([]);
  });
});
