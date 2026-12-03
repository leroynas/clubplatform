"use server";

import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/session";
import { createAdminClient } from "@/lib/supabase/admin";
import { analyzePending, syncClub } from "@/lib/mail/sync";
import { sendReply } from "@/lib/mail/send";

export type ActionResult = { ok: boolean; message: string };

const MAX_BODY = 10_000;

/**
 * Haalt de mail op via de gebruikerssessie. RLS garandeert dat dit alleen lukt
 * voor mail van de eigen club; anders bestaat de mail voor deze gebruiker niet.
 */
async function loadOwnEmail(emailId: string) {
  const session = await getSession();
  const { data: email } = await session.supabase
    .from("emails")
    .select("id, club_id, message_id, from_email, subject, status, mailboxes(address)")
    .eq("id", emailId)
    .maybeSingle();
  return { session, email };
}

async function audit(
  supabase: Awaited<ReturnType<typeof getSession>>["supabase"],
  clubId: string,
  userId: string,
  action: string,
  entityId: string | null,
  meta: Record<string, unknown> = {},
) {
  await supabase.from("audit_log").insert({
    club_id: clubId,
    user_id: userId,
    action,
    entity: "email",
    entity_id: entityId,
    meta,
  });
}

export async function syncInbox(): Promise<ActionResult> {
  const session = await getSession();
  try {
    // club.id komt uit de RLS-gecontroleerde sessie; sync raakt alleen deze club.
    const r = await syncClub(createAdminClient(), session.club.id);
    await audit(session.supabase, session.club.id, session.user.id, "mail_opgehaald", null, r);
    revalidatePath("/", "layout");
    return {
      ok: true,
      message: r.fetched ? `${r.fetched} nieuwe mail(s) opgehaald en geanalyseerd.` : "Geen nieuwe mail.",
    };
  } catch (err) {
    console.error("sync mislukt", err);
    return { ok: false, message: "Ophalen mislukt. Probeer het later opnieuw." };
  }
}

export async function saveDraft(emailId: string, body: string): Promise<ActionResult> {
  const { session, email } = await loadOwnEmail(emailId);
  if (!email) return { ok: false, message: "Mail niet gevonden." };
  if (body.length > MAX_BODY) return { ok: false, message: "Antwoord is te lang." };

  const { data: existing } = await session.supabase
    .from("reply_drafts")
    .select("status")
    .eq("email_id", emailId)
    .maybeSingle();
  if (existing?.status === "verzonden") return { ok: false, message: "Dit antwoord is al verzonden." };

  const { error } = await session.supabase.from("reply_drafts").upsert(
    {
      email_id: emailId,
      club_id: email.club_id,
      body,
      status: "concept",
      updated_by: session.user.id,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "email_id" },
  );
  if (error) return { ok: false, message: "Opslaan mislukt." };
  if (email.status === "nieuw") {
    await session.supabase.from("emails").update({ status: "in_behandeling" }).eq("id", emailId);
  }
  await audit(session.supabase, email.club_id, session.user.id, "concept_opgeslagen", emailId);
  revalidatePath(`/inbox/${emailId}`);
  return { ok: true, message: "Concept opgeslagen." };
}

export async function approveAndSend(emailId: string, body: string): Promise<ActionResult> {
  const { session, email } = await loadOwnEmail(emailId);
  if (!email) return { ok: false, message: "Mail niet gevonden." };
  const text = body.trim();
  if (!text) return { ok: false, message: "Het antwoord is leeg." };
  if (text.length > MAX_BODY) return { ok: false, message: "Antwoord is te lang." };

  const { data: existing } = await session.supabase
    .from("reply_drafts")
    .select("status")
    .eq("email_id", emailId)
    .maybeSingle();
  if (existing?.status === "verzonden") return { ok: false, message: "Dit antwoord is al verzonden." };

  // Eerst de goedgekeurde tekst vastleggen (wie, wat, wanneer), dan pas versturen.
  const approvedAt = new Date().toISOString();
  const { error: saveErr } = await session.supabase.from("reply_drafts").upsert(
    {
      email_id: emailId,
      club_id: email.club_id,
      body: text,
      status: "concept",
      updated_by: session.user.id,
      approved_by: session.user.id,
      approved_at: approvedAt,
      updated_at: approvedAt,
    },
    { onConflict: "email_id" },
  );
  if (saveErr) return { ok: false, message: "Opslaan mislukt; er is niets verzonden." };

  const mailbox = email.mailboxes as unknown as { address: string } | null;
  try {
    const sent = await sendReply({
      clubName: session.club.name,
      replyTo: mailbox?.address ?? process.env.GMAIL_USER!,
      originalTo: email.from_email,
      originalSubject: email.subject,
      originalMessageId: email.message_id,
      body: text,
    });
    await session.supabase
      .from("reply_drafts")
      .update({
        status: "verzonden",
        sent_at: new Date().toISOString(),
        sent_to: sent.sentTo,
        smtp_message_id: sent.messageId,
        error: null,
      })
      .eq("email_id", emailId);
    await session.supabase.from("emails").update({ status: "afgehandeld" }).eq("id", emailId);
    await audit(session.supabase, email.club_id, session.user.id, "antwoord_verzonden", emailId, {
      sent_to: sent.sentTo,
      mode: sent.mode,
    });
    revalidatePath("/", "layout");
    return {
      ok: true,
      message:
        sent.mode === "redirect"
          ? `Verzonden (testmodus: omgeleid naar ${sent.sentTo}).`
          : `Verzonden naar ${sent.sentTo}.`,
    };
  } catch (err) {
    console.error("verzenden mislukt", err);
    await session.supabase
      .from("reply_drafts")
      .update({ status: "mislukt", error: "SMTP-fout" })
      .eq("email_id", emailId);
    await audit(session.supabase, email.club_id, session.user.id, "verzenden_mislukt", emailId);
    revalidatePath(`/inbox/${emailId}`);
    return { ok: false, message: "Verzenden mislukt. Het concept is bewaard; probeer opnieuw." };
  }
}

const STATUSES = ["nieuw", "in_behandeling", "afgehandeld", "genegeerd"] as const;

export async function setEmailStatus(emailId: string, status: string): Promise<ActionResult> {
  if (!STATUSES.includes(status as (typeof STATUSES)[number])) return { ok: false, message: "Ongeldige status." };
  const { session, email } = await loadOwnEmail(emailId);
  if (!email) return { ok: false, message: "Mail niet gevonden." };
  const { error } = await session.supabase.from("emails").update({ status }).eq("id", emailId);
  if (error) return { ok: false, message: "Status wijzigen mislukt." };
  await audit(session.supabase, email.club_id, session.user.id, "status_gewijzigd", emailId, { status });
  revalidatePath("/", "layout");
  return { ok: true, message: "Status bijgewerkt." };
}

export async function reanalyze(emailId: string): Promise<ActionResult> {
  const { session, email } = await loadOwnEmail(emailId);
  if (!email) return { ok: false, message: "Mail niet gevonden." };
  try {
    await analyzePending(createAdminClient(), email.club_id, session.club, emailId);
    await audit(session.supabase, email.club_id, session.user.id, "opnieuw_geanalyseerd", emailId);
    revalidatePath(`/inbox/${emailId}`);
    return { ok: true, message: "Opnieuw geanalyseerd." };
  } catch (err) {
    console.error("analyse mislukt", err);
    return { ok: false, message: "Analyse mislukt." };
  }
}
