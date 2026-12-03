import Link from "next/link";
import { AlertTriangle, ArrowRight, CalendarDays, HandHeart, Inbox, Wallet } from "lucide-react";
import { getSession } from "@/lib/session";
import { requireMockData } from "@/lib/mock";
import {
  EMAIL_STATUS,
  SHIFT_ROLE,
  URGENCY,
  amsterdamHour,
  categoryLabel,
  euro,
  formatDate,
  formatDateTime,
  type EmailStatus,
  type Urgency,
} from "@/lib/mock/format";
import { Badge, Card, CardHeader, MockNotice, PageHeader, StatCard, buttonStyles } from "@/components/ui";

type Analysis = { urgency: Urgency | null; categories: string[] | null; summary: string | null };
type EmailRow = {
  id: string;
  subject: string;
  from_name: string | null;
  received_at: string;
  status: EmailStatus;
  email_analyses: Analysis | Analysis[] | null;
};

const OPEN: EmailStatus[] = ["nieuw", "in_behandeling"];

function analysisOf(row: EmailRow): Analysis | null {
  const a = row.email_analyses;
  return Array.isArray(a) ? (a[0] ?? null) : a;
}

function greeting() {
  const h = amsterdamHour();
  if (h < 6) return "Goedenacht";
  if (h < 12) return "Goedemorgen";
  if (h < 18) return "Goedemiddag";
  return "Goedenavond";
}

function SampleBadge() {
  return <span className="text-[11px] font-medium uppercase tracking-wide text-slate-400">Voorbeeld</span>;
}

export default async function DashboardPage() {
  const { supabase, club, displayName } = await getSession();
  const data = requireMockData(club.slug);

  // Echte inbox-data. RLS beperkt al tot de eigen club(s); de extra filter op
  // club_id zorgt dat een gebruiker met meerdere clubs alleen de actieve ziet.
  const { data: rows, error } = await supabase
    .from("emails")
    .select("id, subject, from_name, received_at, status, email_analyses(urgency, categories, summary)")
    .eq("club_id", club.id)
    .order("received_at", { ascending: false })
    .limit(500);

  const emails = (rows ?? []) as EmailRow[];
  const open = emails.filter((e) => OPEN.includes(e.status));
  const nieuw = emails.filter((e) => e.status === "nieuw").length;
  const urgent = open.filter((e) => {
    const u = analysisOf(e)?.urgency;
    return u === "hoog" || u === "kritiek";
  }).length;
  const rank = (e: EmailRow) => {
    const u = analysisOf(e)?.urgency;
    return u ? URGENCY[u].rank : 4; // niet-geanalyseerd achteraan
  };
  const top = [...open]
    .sort((a, b) => rank(a) - rank(b) || b.received_at.localeCompare(a.received_at))
    .slice(0, 5);

  // Nepdata
  const firstName = displayName.split(" ")[0];
  const matches = data.events.filter((e) => e.kind === "wedstrijd");
  const trainings = data.events.filter((e) => e.kind === "training");
  const openShifts = data.shifts.filter((s) => s.assignee === null);
  const teamName = (id: string) => data.teams.find((t) => t.id === id)?.name ?? id;
  const cs = data.contributionSummary;
  const collectedPct = Math.round((cs.collected / cs.totalDue) * 100);
  const newApplications = data.applications.filter((a) => a.status === "nieuw");

  return (
    <>
      <PageHeader
        title={`${greeting()}, ${firstName}`}
        description={`Overzicht van ${club.name} · week ${data.week.number} (${data.week.label})`}
        actions={
          <Link href="/inbox" className={buttonStyles.primary}>
            <Inbox className="size-4" /> Naar inbox
          </Link>
        }
      />
      <MockNotice />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Nieuwe mails" value={error ? "–" : nieuw} hint="Live uit de inbox" tone="blue" />
        <StatCard
          label="Urgent & open"
          value={error ? "–" : urgent}
          hint={urgent > 0 ? "Hoog of kritiek" : "Niets urgents"}
          tone={urgent > 0 ? "red" : "green"}
        />
        <StatCard label="Leden" value={data.info.totalMembers} hint={`${data.teams.length} teams (voorbeeld)`} />
        <StatCard
          label="Contributie open"
          value={euro(cs.openAmount, { round: true })}
          hint={`${cs.openCount} leden (voorbeeld)`}
          tone="amber"
        />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        {/* ------------------------------------------------ echte inbox */}
        <Card className="lg:col-span-2">
          <CardHeader
            title="Urgente open mail"
            action={<Badge tone="green">Live</Badge>}
          />
          {error ? (
            <p className="px-5 py-8 text-sm text-red-700">De inbox kon niet worden geladen. Probeer het later opnieuw.</p>
          ) : emails.length === 0 ? (
            <div className="px-5 py-10 text-center">
              <Inbox className="mx-auto size-8 text-slate-300" />
              <p className="mt-3 text-sm font-medium text-slate-700">Nog geen mail opgehaald</p>
              <p className="mt-1 text-sm text-slate-500">Haal in de inbox de eerste mails op voor {club.name}.</p>
              <Link href="/inbox" className={`${buttonStyles.secondary} mt-4`}>
                Naar inbox
              </Link>
            </div>
          ) : top.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-slate-500">
              Alles is afgehandeld — er staan geen open mails.
            </p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {top.map((e) => {
                const a = analysisOf(e);
                const u = a?.urgency ? URGENCY[a.urgency] : null;
                return (
                  <li key={e.id}>
                    <Link href={`/inbox/${e.id}`} className="flex gap-4 px-5 py-3.5 hover:bg-slate-50">
                      <div className="w-20 shrink-0 pt-0.5">
                        {u ? <Badge tone={u.tone}>{u.label}</Badge> : <Badge>Niet geanalyseerd</Badge>}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline justify-between gap-3">
                          <p className="truncate text-sm font-medium text-slate-900">{e.subject || "(geen onderwerp)"}</p>
                          <span className="shrink-0 text-xs text-slate-400">{formatDateTime(e.received_at)}</span>
                        </div>
                        <p className="truncate text-xs text-slate-500">
                          {e.from_name ?? "Onbekende afzender"} · {EMAIL_STATUS[e.status].label}
                        </p>
                        {a?.summary && <p className="mt-1 line-clamp-1 text-sm text-slate-600">{a.summary}</p>}
                        {a?.categories && a.categories.length > 0 && (
                          <div className="mt-1.5 flex flex-wrap gap-1">
                            {a.categories.map((c) => (
                              <Badge key={c} tone="slate">
                                {categoryLabel(c)}
                              </Badge>
                            ))}
                          </div>
                        )}
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
          {emails.length > 0 && !error && (
            <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3 text-xs text-slate-500">
              <span>
                {open.length} open · {emails.length} totaal
              </span>
              <Link href="/inbox" className="inline-flex items-center gap-1 font-medium text-slate-700 hover:text-slate-900">
                Alle mail <ArrowRight className="size-3.5" />
              </Link>
            </div>
          )}
        </Card>

        {/* ------------------------------------------------ contributie */}
        <Card>
          <CardHeader title="Contributie" action={<SampleBadge />} />
          <div className="p-5">
            <div className="flex items-baseline justify-between">
              <p className="text-sm text-slate-500">Seizoen {data.info.season}</p>
              <p className="text-sm font-medium tabular-nums">{collectedPct}% binnen</p>
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
              <div className="h-full rounded-full bg-emerald-500" style={{ width: `${collectedPct}%` }} />
            </div>
            <dl className="mt-4 space-y-2 text-sm">
              <Row label="Ontvangen" value={euro(cs.collected, { round: true })} />
              <Row label={`Open (${cs.openCount} leden)`} value={euro(cs.openAmount, { round: true })} />
              <Row label={`Termijnregelingen (${cs.plansCount})`} value={euro(cs.plansRemaining, { round: true })} />
            </dl>
            <Link href="/contributie" className={`${buttonStyles.secondary} mt-5 w-full`}>
              <Wallet className="size-4" /> Contributie bekijken
            </Link>
          </div>
        </Card>

        {/* ------------------------------------------------ wedstrijden */}
        <Card className="lg:col-span-2">
          <CardHeader
            title={`Wedstrijden deze week · ${trainings.length} trainingen`}
            action={<SampleBadge />}
          />
          <ul className="divide-y divide-slate-100">
            {matches.map((m) => (
              <li key={m.id} className="flex items-center gap-4 px-5 py-3 text-sm">
                <div className="w-24 shrink-0 text-slate-500">
                  <p>{formatDate(m.date, "dagkort")}</p>
                  <p className="tabular-nums text-slate-900">{m.start}</p>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">
                    {m.home ? `${teamName(m.teamId)} – ${m.opponent}` : `${m.opponent} – ${teamName(m.teamId)}`}
                  </p>
                  <p className="truncate text-xs text-slate-500">{m.field}</p>
                </div>
                <Badge tone={m.home ? "green" : "slate"}>{m.home ? "Thuis" : "Uit"}</Badge>
                {m.home && m.referee === null && (
                  <Badge tone="amber">
                    <AlertTriangle className="size-3" /> Geen scheidsrechter
                  </Badge>
                )}
              </li>
            ))}
          </ul>
          <div className="border-t border-slate-100 px-5 py-3 text-xs">
            <Link href="/agenda" className="inline-flex items-center gap-1 font-medium text-slate-700 hover:text-slate-900">
              <CalendarDays className="size-3.5" /> Volledige agenda
            </Link>
          </div>
        </Card>

        {/* ------------------------------------------------ vrijwilligers */}
        <Card>
          <CardHeader title={`Open diensten (${openShifts.length})`} action={<SampleBadge />} />
          <ul className="divide-y divide-slate-100">
            {openShifts.slice(0, 5).map((s) => (
              <li key={s.id} className="px-5 py-3 text-sm">
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate font-medium">{s.title}</p>
                  <Badge tone={SHIFT_ROLE[s.role].tone}>{SHIFT_ROLE[s.role].label}</Badge>
                </div>
                <p className="text-xs text-slate-500">
                  {formatDate(s.date, "dagkort")} · {s.start}–{s.end} · {s.location}
                </p>
              </li>
            ))}
          </ul>
          {newApplications.length > 0 && (
            <div className="border-t border-slate-100 bg-blue-50/50 px-5 py-3 text-sm text-slate-700">
              <span className="font-medium">{newApplications.length} nieuwe aanmelding{newApplications.length > 1 ? "en" : ""}:</span>{" "}
              {newApplications.map((a) => a.name).join(", ")}
            </div>
          )}
          <div className="border-t border-slate-100 px-5 py-3 text-xs">
            <Link href="/vrijwilligers" className="inline-flex items-center gap-1 font-medium text-slate-700 hover:text-slate-900">
              <HandHeart className="size-3.5" /> Vrijwilligers
            </Link>
          </div>
        </Card>
      </div>
    </>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between">
      <dt className="text-slate-500">{label}</dt>
      <dd className="font-medium tabular-nums">{value}</dd>
    </div>
  );
}
