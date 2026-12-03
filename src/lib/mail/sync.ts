import type { SupabaseClient } from "@supabase/supabase-js";
import { analyzeEmail } from "@/lib/ai/analyze";
import { redactForStorage } from "@/lib/privacy/redact";
import { fetchNewMail } from "./imap";

/**
 * Synchroniseert de mailbox(en) van één club en analyseert nieuwe mail.
 * Draait met de admin-client: de aanroeper MOET clubId vooraf hebben
 * gecontroleerd via de sessie van de gebruiker. Elke query filtert expliciet
 * op clubId, zodat data nooit tussen clubs kan lekken.
 */
export async function syncClub(admin: SupabaseClient, clubId: string) {
  const { data: club, error: clubErr } = await admin
    .from("clubs")
    .select("id, name, sport")
    .eq("id", clubId)
    .single();
  if (clubErr) throw clubErr;

  const { data: mailboxes, error: mbErr } = await admin
    .from("mailboxes")
    .select("id, imap_folder, last_uid, uid_validity")
    .eq("club_id", clubId);
  if (mbErr) throw mbErr;

  let fetched = 0;
  for (const mb of mailboxes ?? []) {
    const { mails, uidValidity, maxUid } = await fetchNewMail(
      mb.imap_folder,
      Number(mb.last_uid),
      mb.uid_validity === null ? null : Number(mb.uid_validity),
    );
    if (mails.length) {
      const rows = mails.map((m) => {
        const body = redactForStorage(m.text);
        const subject = redactForStorage(m.subject);
        return {
          club_id: clubId,
          mailbox_id: mb.id,
          message_id: m.messageId,
          imap_uid: m.uid,
          from_name: m.fromName,
          from_email: m.fromEmail,
          to_email: m.to,
          subject: subject.text,
          body_text: body.text,
          redactions: [...new Set([...body.redactions, ...subject.redactions])],
          received_at: m.receivedAt.toISOString(),
        };
      });
      const { error } = await admin
        .from("emails")
        .upsert(rows, { onConflict: "mailbox_id,message_id", ignoreDuplicates: true });
      if (error) throw error;
      fetched += mails.length;
    }
    await admin
      .from("mailboxes")
      .update({ last_uid: maxUid, uid_validity: uidValidity, last_synced_at: new Date().toISOString() })
      .eq("id", mb.id)
      .eq("club_id", clubId);
  }

  const analyzed = await analyzePending(admin, clubId, club);
  return { fetched, analyzed };
}

/** Analyseert mails van deze club die nog geen (geslaagde) analyse hebben. */
export async function analyzePending(
  admin: SupabaseClient,
  clubId: string,
  club: { name: string; sport: string },
  onlyEmailId?: string,
) {
  let q = admin
    .from("emails")
    .select("id, from_name, from_email, to_email, subject, body_text, received_at, email_analyses(status)")
    .eq("club_id", clubId);
  if (onlyEmailId) q = q.eq("id", onlyEmailId);
  const { data: emails, error } = await q;
  if (error) throw error;

  const todo = (emails ?? []).filter((e) => {
    if (onlyEmailId) return true;
    const a = e.email_analyses as unknown as { status: string } | { status: string }[] | null;
    const status = Array.isArray(a) ? a[0]?.status : a?.status;
    return status !== "klaar";
  });

  // Beperkte parallelliteit: snel genoeg, en vriendelijk voor rate limits.
  const CONCURRENCY = 4;
  let done = 0;
  for (let i = 0; i < todo.length; i += CONCURRENCY) {
    await Promise.all(
      todo.slice(i, i + CONCURRENCY).map(async (e) => {
        const r = await analyzeEmail({
          clubName: club.name,
          clubSport: club.sport,
          fromName: e.from_name,
          fromEmail: e.from_email,
          to: e.to_email,
          subject: e.subject,
          receivedAt: e.received_at,
          body: e.body_text,
        });
        const base = {
          email_id: e.id,
          club_id: clubId,
          model: r.model,
          input_tokens: r.inputTokens,
          output_tokens: r.outputTokens,
          cost_usd: r.costUsd,
          created_at: new Date().toISOString(),
        };
        const row: Record<string, unknown> = r.ok
          ? {
              ...base,
              status: "klaar",
              error: null,
              categories: r.analysis.categories,
              urgency: r.analysis.urgency,
              urgency_reason: r.analysis.urgency_reason,
              summary: r.analysis.summary,
              extracted: { ...r.analysis.extracted, handling_note: r.analysis.handling_note },
              flags: r.analysis.flags,
              route_to: r.analysis.route_to,
              reply_language: r.analysis.reply_language,
              suggested_reply: r.analysis.suggested_reply,
            }
          : { ...base, status: "mislukt", error: r.error };
        const { error: upErr } = await admin.from("email_analyses").upsert(row, { onConflict: "email_id" });
        if (upErr) throw upErr;

        // Concept klaarzetten, maar nooit een al verzonden antwoord overschrijven.
        if (r.ok && r.analysis.suggested_reply) {
          const { data: existing } = await admin
            .from("reply_drafts")
            .select("status")
            .eq("email_id", e.id)
            .eq("club_id", clubId)
            .maybeSingle();
          if (!existing || existing.status === "concept") {
            await admin.from("reply_drafts").upsert(
              {
                email_id: e.id,
                club_id: clubId,
                body: r.analysis.suggested_reply,
                status: "concept",
                updated_by: null,
                updated_at: new Date().toISOString(),
              },
              { onConflict: "email_id" },
            );
          }
        }
        if (r.ok && r.analysis.categories.includes("spam")) {
          await admin.from("emails").update({ status: "genegeerd" }).eq("id", e.id).eq("club_id", clubId).eq("status", "nieuw");
        }
        done++;
      }),
    );
  }
  return done;
}
