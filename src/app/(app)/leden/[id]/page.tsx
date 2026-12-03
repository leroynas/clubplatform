import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Lock, Mail, ShieldAlert } from "lucide-react";
import { getSession } from "@/lib/session";
import { requireMockData } from "@/lib/mock";
import {
  CONTRIBUTION_STATUS,
  EMAIL_STATUS,
  MEMBER_STATUS,
  ROLE_LABEL,
  euro,
  formatDate,
  formatDateTime,
  maskEmail,
  maskPhone,
  type EmailStatus,
} from "@/lib/mock/format";
import { Badge, Card, CardHeader, MockNotice, PageHeader, buttonStyles } from "@/components/ui";

type MailRow = {
  id: string;
  subject: string;
  from_name: string | null;
  received_at: string;
  status: EmailStatus;
  email_analyses: { categories: string[] | null } | { categories: string[] | null }[] | null;
};

export default async function LidPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, club } = await getSession();
  const data = requireMockData(club.slug);
  // Opzoeken binnen de data van de eigen club: een id van een andere club geeft 404.
  const member = data.members.find((m) => m.id === id);
  if (!member) notFound();

  const team = member.teamId ? data.teams.find((t) => t.id === member.teamId) : undefined;
  const contribution = data.contributions.find((c) => c.memberId === member.id);
  const shifts = data.shifts.filter((s) => s.assignee === member.name);

  // Echte koppeling met de inbox: mails van dit lid of van de ouder/verzorger.
  const senders = [member.name, member.guardian?.name].filter((n): n is string => Boolean(n));
  const { data: mailRows } = await supabase
    .from("emails")
    .select("id, subject, from_name, received_at, status, email_analyses(categories)")
    .eq("club_id", club.id)
    .in("from_name", senders)
    .order("received_at", { ascending: false })
    .limit(10);
  const mails = (mailRows ?? []) as MailRow[];

  return (
    <>
      <Link href="/leden" className="mb-4 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-900">
        <ArrowLeft className="size-4" /> Alle leden
      </Link>
      <PageHeader
        title={member.name}
        description={`Lidnummer ${member.lidnummer} · lid sinds ${formatDate(member.memberSince)}`}
        actions={
          <button type="button" className={buttonStyles.secondary}>
            Wijzigen in Sportlink
          </button>
        }
      />
      <MockNotice />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader
              title="Gegevens"
              action={<Badge tone={MEMBER_STATUS[member.status].tone}>{MEMBER_STATUS[member.status].label}</Badge>}
            />
            <dl className="grid gap-x-6 gap-y-4 p-5 text-sm sm:grid-cols-2">
              <Field label="Geboortejaar" value={String(member.birthYear)} />
              <Field label="Team" value={team ? team.name : "—"} href={team ? `/teams/${team.id}` : undefined} />
              <Field label="Rollen" value={member.roles.map((r) => ROLE_LABEL[r]).join(", ")} />
              <Field label="Lid sinds" value={formatDate(member.memberSince)} />
              <Field label="E-mail" value={maskEmail(member.email)} />
              <Field label="Telefoon" value={maskPhone(member.phoneLast2)} />
              {member.remark && <Field label="Opmerking" value={member.remark} />}
            </dl>
            <p className="flex items-center gap-1.5 border-t border-slate-100 px-5 py-3 text-xs text-slate-500">
              <Lock className="size-3.5" /> Contactgegevens gemaskeerd. Volledige gegevens staan in Sportlink.
            </p>
          </Card>

          {member.guardian && (
            <Card>
              <CardHeader title="Ouder / verzorger" />
              <dl className="grid gap-x-6 gap-y-4 p-5 text-sm sm:grid-cols-2">
                <Field label="Naam" value={member.guardian.name} />
                <Field label="Relatie" value={member.guardian.relation} />
                <Field label="E-mail" value={maskEmail(member.guardian.email)} />
              </dl>
            </Card>
          )}

          <Card>
            <CardHeader title="Mail in de inbox" action={<Badge tone="green">Live</Badge>} />
            {mails.length === 0 ? (
              <p className="px-5 py-6 text-sm text-slate-500">
                Geen mail van {senders.join(" of ")} in de inbox.
              </p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {mails.map((m) => {
                  const a = Array.isArray(m.email_analyses) ? m.email_analyses[0] : m.email_analyses;
                  const sensitive = a?.categories?.includes("medisch_welzijn");
                  return (
                    <li key={m.id}>
                      <Link href={`/inbox/${m.id}`} className="flex items-center gap-3 px-5 py-3 text-sm hover:bg-slate-50">
                        <Mail className="size-4 shrink-0 text-slate-400" />
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-medium">
                            {sensitive ? (
                              <span className="inline-flex items-center gap-1 text-slate-500">
                                <ShieldAlert className="size-3.5" /> Gevoelige mail — onderwerp verborgen
                              </span>
                            ) : (
                              m.subject || "(geen onderwerp)"
                            )}
                          </p>
                          <p className="text-xs text-slate-500">
                            {m.from_name} · {formatDateTime(m.received_at)}
                          </p>
                        </div>
                        <Badge tone={EMAIL_STATUS[m.status].tone}>{EMAIL_STATUS[m.status].label}</Badge>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>
        </div>

        <div className="space-y-6">
          {member.sensitive && (
            <Card className="border-red-200">
              <div className="flex gap-3 p-5">
                <ShieldAlert className="size-5 shrink-0 text-red-600" />
                <div className="text-sm">
                  <p className="font-medium text-red-800">Gevoelige informatie vastgelegd</p>
                  <p className="mt-1 text-slate-600">
                    Er is {member.sensitive.kind}e informatie bekend. Alleen zichtbaar voor{" "}
                    {member.sensitive.visibleTo} en de jeugdcoördinator; wordt niet getoond in overzichten of
                    samenvattingen.
                  </p>
                </div>
              </div>
            </Card>
          )}

          <Card>
            <CardHeader title="Contributie" />
            {contribution ? (
              <dl className="space-y-3 p-5 text-sm">
                <div className="flex justify-between">
                  <dt className="text-slate-500">Status</dt>
                  <dd>
                    <Badge tone={CONTRIBUTION_STATUS[contribution.status].tone}>
                      {CONTRIBUTION_STATUS[contribution.status].label}
                    </Badge>
                  </dd>
                </div>
                <Line label="Tarief" value={contribution.tariff} />
                <Line label="Bedrag" value={euro(contribution.amount)} />
                <Line label="Betaald" value={euro(contribution.paid)} />
                {contribution.installments && (
                  <Line
                    label="Termijnen"
                    value={`${contribution.installments.paid} van ${contribution.installments.total}`}
                  />
                )}
                {contribution.note && <p className="text-xs text-slate-500">{contribution.note}</p>}
              </dl>
            ) : (
              <p className="p-5 text-sm text-slate-500">Nog geen contributie (proeflid).</p>
            )}
          </Card>

          <Card>
            <CardHeader title="Vrijwilligersdiensten" />
            {shifts.length === 0 ? (
              <p className="p-5 text-sm text-slate-500">Geen diensten ingepland deze week.</p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {shifts.map((s) => (
                  <li key={s.id} className="px-5 py-3 text-sm">
                    <p className="font-medium">{s.title}</p>
                    <p className="text-xs text-slate-500">
                      {formatDate(s.date, "dagkort")} · {s.start}–{s.end}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </>
  );
}

function Field({ label, value, href }: { label: string; value: string; href?: string }) {
  return (
    <div>
      <dt className="text-xs text-slate-500">{label}</dt>
      <dd className="mt-0.5 font-medium text-slate-900">
        {href ? (
          <Link href={href} className="hover:underline">
            {value}
          </Link>
        ) : (
          value
        )}
      </dd>
    </div>
  );
}

function Line({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between">
      <dt className="text-slate-500">{label}</dt>
      <dd className="font-medium tabular-nums">{value}</dd>
    </div>
  );
}
