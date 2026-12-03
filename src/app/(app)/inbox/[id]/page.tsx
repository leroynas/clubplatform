import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, EyeOff, HeartPulse, Info, ShieldAlert, TriangleAlert } from "lucide-react";
import { Badge, Card, CardHeader } from "@/components/ui";
import { getSession } from "@/lib/session";
import { EmailActions, ReplyEditor } from "../client";
import { CategoryBadges, FlagBadges, ROUTE_LABELS, STATUS, UrgencyBadge, formatDate } from "../labels";

export const maxDuration = 300;

type Extracted = {
  afzender_rol?: string;
  betrokken_personen?: { naam: string; rol: string }[];
  lidnummer?: string | null;
  team?: string | null;
  onderwerpen?: string[];
  gevraagde_acties?: string[];
  datums?: string[];
  handling_note?: string;
};

type AnalysisRow = {
  status: "klaar" | "mislukt";
  error: string | null;
  model: string | null;
  categories: string[];
  flags: string[];
  urgency: string | null;
  urgency_reason: string | null;
  summary: string | null;
  route_to: string;
  extracted: Extracted | null;
  suggested_reply: string | null;
  cost_usd: number | string;
  input_tokens: number;
  output_tokens: number;
};

type DraftRow = {
  body: string;
  status: "concept" | "verzonden" | "mislukt";
  sent_at: string;
  sent_to: string | null;
};

const ACTION_LABELS: Record<string, string> = {
  mail_opgehaald: "Mail opgehaald",
  concept_opgeslagen: "Concept opgeslagen",
  antwoord_verzonden: "Antwoord goedgekeurd en verzonden",
  verzenden_mislukt: "Verzenden mislukt",
  status_gewijzigd: "Status gewijzigd",
  opnieuw_geanalyseerd: "Opnieuw geanalyseerd",
};

export default async function EmailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const { supabase } = await getSession();

  // RLS: mail van een andere club bestaat voor deze gebruiker simpelweg niet (404).
  const { data: email } = await supabase
    .from("emails")
    .select("*, email_analyses(*), reply_drafts(*)")
    .eq("id", id)
    .maybeSingle();
  if (!email) notFound();

  const one = <T,>(v: T | T[] | null): T | null => (Array.isArray(v) ? (v[0] ?? null) : v);
  const a = one(email.email_analyses) as AnalysisRow | null;
  const draft = one(email.reply_drafts) as DraftRow | null;
  const ex: Extracted = a?.extracted ?? {};
  const flags: string[] = a?.flags ?? [];
  const sent = draft?.status === "verzonden";

  const { data: log } = await supabase
    .from("audit_log")
    .select("action, created_at, meta")
    .eq("entity_id", id)
    .order("created_at", { ascending: false })
    .limit(10);

  const redirectTo = process.env.OUTBOUND_MODE === "live" ? null : process.env.GMAIL_USER ?? null;

  return (
    <div className="mx-auto max-w-6xl">
      <Link href="/inbox" className="mb-4 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-900">
        <ArrowLeft className="size-4" /> Terug naar inbox
      </Link>

      <div className="mb-5 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold">{email.subject}</h1>
          <p className="mt-1 text-sm text-slate-500">
            {email.from_name} &lt;{email.from_email}&gt; · aan {email.to_email} · {formatDate(email.received_at)}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <UrgencyBadge urgency={a?.urgency} />
          <Badge tone={STATUS[email.status]?.tone}>{STATUS[email.status]?.label}</Badge>
        </div>
      </div>

      {flags.includes("mogelijke_prompt_injectie") && (
        <Banner tone="red" icon={ShieldAlert} title="Verdachte mail: bevat verborgen instructies">
          Deze mail probeert de AI-assistent opdrachten te geven. Die zijn niet uitgevoerd — de AI kan niets versturen en heeft
          geen toegang tot ledengegevens. Deel nooit ledengegevens op basis van deze mail en verifieer de afzender via een bekend
          kanaal.
        </Banner>
      )}
      {flags.includes("veiligheidsrisico") && (
        <Banner tone="red" icon={TriangleAlert} title="Veiligheidsrisico — direct actie nodig">
          {a?.urgency_reason}
        </Banner>
      )}
      {flags.includes("medische_info") && (
        <Banner tone="amber" icon={HeartPulse} title="Bevat medische informatie">
          Bijzonder persoonsgegeven (AVG). Alleen delen met wie het echt nodig heeft — volg de wens van de afzender.
        </Banner>
      )}
      {flags.includes("anonimiteit_gevraagd") && (
        <Banner tone="amber" icon={EyeOff} title="Afzender vraagt om discretie">
          Deel de naam van de afzender niet met betrokkenen.
        </Banner>
      )}

      <div className="grid gap-5 lg:grid-cols-5">
        <div className="space-y-5 lg:col-span-3">
          <Card>
            <CardHeader title="AI-analyse" action={a && <span className="text-xs text-slate-400">{a.model}</span>} />
            {!a ? (
              <p className="px-5 py-4 text-sm text-slate-500">Nog niet geanalyseerd.</p>
            ) : a.status === "mislukt" ? (
              <p className="px-5 py-4 text-sm text-red-600">Analyse mislukt: {a.error}</p>
            ) : (
              <div className="space-y-4 px-5 py-4 text-sm">
                <p className="text-base leading-relaxed">{a.summary}</p>
                <div className="flex flex-wrap gap-1.5">
                  <CategoryBadges categories={a.categories} />
                  <FlagBadges flags={flags} />
                </div>
                {ex.handling_note && (
                  <div className="flex gap-2 rounded-lg bg-blue-50 p-3 text-blue-900">
                    <Info className="mt-0.5 size-4 shrink-0" />
                    <p>{ex.handling_note}</p>
                  </div>
                )}
                <dl className="grid grid-cols-[10rem_1fr] gap-x-4 gap-y-2">
                  <Dt>Doorzetten naar</Dt>
                  <dd>{ROUTE_LABELS[a.route_to] ?? a.route_to}</dd>
                  <Dt>Urgentie</Dt>
                  <dd>{a.urgency_reason}</dd>
                  {!!ex.betrokken_personen?.length && (
                    <>
                      <Dt>Betrokkenen</Dt>
                      <dd>{ex.betrokken_personen.map((p) => `${p.naam} (${p.rol})`).join(", ")}</dd>
                    </>
                  )}
                  {ex.team && (
                    <>
                      <Dt>Team</Dt>
                      <dd>{ex.team}</dd>
                    </>
                  )}
                  {ex.lidnummer && (
                    <>
                      <Dt>Lidnummer</Dt>
                      <dd>{ex.lidnummer}</dd>
                    </>
                  )}
                  {!!ex.onderwerpen?.length && (
                    <>
                      <Dt>Wat speelt er</Dt>
                      <dd>
                        <ul className="list-disc pl-4">
                          {ex.onderwerpen.map((o) => (
                            <li key={o}>{o}</li>
                          ))}
                        </ul>
                      </dd>
                    </>
                  )}
                  {!!ex.gevraagde_acties?.length && (
                    <>
                      <Dt>Actiepunten</Dt>
                      <dd>
                        <ul className="list-disc pl-4">
                          {ex.gevraagde_acties.map((o) => (
                            <li key={o}>{o}</li>
                          ))}
                        </ul>
                      </dd>
                    </>
                  )}
                  {!!ex.datums?.length && (
                    <>
                      <Dt>Data</Dt>
                      <dd>{ex.datums.join(", ")}</dd>
                    </>
                  )}
                </dl>
              </div>
            )}
          </Card>

          <Card>
            <CardHeader title="Originele mail" />
            <div className="px-5 py-4">
              {email.redactions?.includes("bsn") && (
                <p className="mb-3 rounded-md bg-slate-100 px-3 py-2 text-xs text-slate-600">
                  Een BSN is automatisch verwijderd: de club mag dit niet verwerken.
                </p>
              )}
              <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed text-slate-800">{email.body_text}</pre>
            </div>
          </Card>
        </div>

        <div className="space-y-5 lg:col-span-2">
          <Card>
            <CardHeader
              title={sent ? "Verzonden antwoord" : "Antwoord"}
              action={
                sent ? (
                  <Badge tone="green">Verzonden</Badge>
                ) : draft?.status === "mislukt" ? (
                  <Badge tone="red">Verzenden mislukt</Badge>
                ) : draft ? (
                  <Badge tone="blue">Concept</Badge>
                ) : null
              }
            />
            <div className="px-5 py-4">
              {!draft && a?.status === "klaar" && !a.suggested_reply && (
                <p className="mb-3 text-sm text-slate-500">
                  De AI stelt bewust geen antwoord voor bij deze mail. Je kunt zelf een antwoord schrijven als dat nodig is.
                </p>
              )}
              {sent && (
                <p className="mb-3 text-xs text-slate-500">
                  Verzonden op {formatDate(draft.sent_at)} naar {draft.sent_to}
                </p>
              )}
              <ReplyEditor
                emailId={email.id}
                initialBody={draft?.body ?? ""}
                recipient={email.from_email}
                redirectTo={redirectTo}
                suspicious={flags.includes("mogelijke_prompt_injectie")}
                sent={sent}
              />
            </div>
          </Card>

          <Card>
            <CardHeader title="Afhandeling" />
            <div className="px-5 py-4">
              <EmailActions emailId={email.id} status={email.status} />
            </div>
          </Card>

          <Card>
            <CardHeader title="Logboek" />
            <ul className="space-y-2 px-5 py-4 text-sm">
              {(log ?? []).length === 0 && <li className="text-slate-500">Nog geen acties.</li>}
              {(log ?? []).map((l, i) => (
                <li key={i} className="flex justify-between gap-4">
                  <span>{ACTION_LABELS[l.action] ?? l.action}</span>
                  <span className="text-xs text-slate-400">{formatDate(l.created_at)}</span>
                </li>
              ))}
              {a && (
                <li className="border-t border-slate-100 pt-2 text-xs text-slate-400">
                  AI-kosten deze mail: ${Number(a.cost_usd).toFixed(3)} ({a.input_tokens} in / {a.output_tokens} uit)
                </li>
              )}
            </ul>
          </Card>
        </div>
      </div>
    </div>
  );
}

function Dt({ children }: { children: React.ReactNode }) {
  return <dt className="text-slate-500">{children}</dt>;
}

function Banner({
  tone,
  icon: Icon,
  title,
  children,
}: {
  tone: "red" | "amber";
  icon: React.ElementType;
  title: string;
  children: React.ReactNode;
}) {
  const styles = tone === "red" ? "border-red-200 bg-red-50 text-red-900" : "border-amber-200 bg-amber-50 text-amber-900";
  return (
    <div className={`mb-4 flex gap-3 rounded-xl border p-4 ${styles}`}>
      <Icon className="mt-0.5 size-5 shrink-0" />
      <div className="text-sm">
        <p className="font-semibold">{title}</p>
        <p className="mt-1">{children}</p>
      </div>
    </div>
  );
}
