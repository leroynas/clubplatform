import Link from "next/link";
import { notFound } from "next/navigation";
import { AlertTriangle, ArrowLeft, ShieldAlert } from "lucide-react";
import { getSession } from "@/lib/session";
import { requireMockData } from "@/lib/mock";
import { DAY_LONG, MEMBER_STATUS, ROLE_LABEL, formatDate } from "@/lib/mock/format";
import { Badge, Card, CardHeader, MockNotice, PageHeader, StatCard, Table, Td } from "@/components/ui";

export default async function TeamPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { club } = await getSession();
  const data = requireMockData(club.slug);
  // Alleen teams van de eigen club; een team-id van een andere club geeft 404.
  const team = data.teams.find((t) => t.id === id);
  if (!team) notFound();

  const isStaff = (roles: string[]) => roles.some((r) => r !== "speler") && !roles.includes("speler");
  const members = data.members
    .filter((m) => m.teamId === team.id)
    .sort((a, b) => Number(isStaff(b.roles)) - Number(isStaff(a.roles)) || a.name.localeCompare(b.name, "nl"));
  const events = data.events.filter((e) => e.teamId === team.id);
  const matches = events.filter((e) => e.kind === "wedstrijd");
  const absences = events.reduce((n, e) => n + (e.absences ?? 0), 0);

  return (
    <>
      <Link href="/teams" className="mb-4 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-900">
        <ArrowLeft className="size-4" /> Alle teams
      </Link>
      <PageHeader title={team.name} description={`${team.fullName} · ${team.competition}`} />
      <MockNotice />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Spelers" value={team.players} />
        <StatCard label="Trainingen per week" value={team.training.length} />
        <StatCard label="Wedstrijden deze week" value={matches.length} />
        <StatCard label="Afmeldingen deze week" value={absences} tone={absences > 0 ? "amber" : "green"} hint={absences > 0 ? "Zie agenda" : "Geen"} />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader title={`Week ${data.week.number} · ${data.week.label}`} />
            <ul className="divide-y divide-slate-100">
              {events.map((e) => (
                <li key={e.id} className="flex flex-wrap items-center gap-3 px-5 py-3 text-sm">
                  <div className="w-32 shrink-0">
                    <p className="text-slate-700">{formatDate(e.date, "dagkort")}</p>
                    <p className="text-xs tabular-nums text-slate-500">
                      {e.start}–{e.end}
                    </p>
                  </div>
                  <Badge tone={e.kind === "wedstrijd" ? "green" : "blue"}>
                    {e.kind === "wedstrijd" ? "Wedstrijd" : "Training"}
                  </Badge>
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">
                      {e.kind === "wedstrijd" ? `${e.home ? "Thuis" : "Uit"} vs ${e.opponent}` : team.trainers.join(", ") || "Training"}
                    </p>
                    <p className="text-xs text-slate-500">
                      {e.field}
                      {e.note && ` · ${e.note}`}
                    </p>
                  </div>
                  {e.absences ? <Badge tone="amber">{e.absences} afgemeld</Badge> : null}
                  {e.kind === "wedstrijd" && e.home && e.referee === null && (
                    <Badge tone="amber">
                      <AlertTriangle className="size-3" /> Scheidsrechter open
                    </Badge>
                  )}
                </li>
              ))}
            </ul>
          </Card>

          <Card>
            <CardHeader title="Selectie" action={<span className="text-xs text-slate-400">{members.length} in voorbeelddata</span>} />
            {members.length === 0 ? (
              <p className="p-5 text-sm text-slate-500">Geen leden van dit team in de voorbeelddata.</p>
            ) : (
              <Table head={["Naam", "Lidnummer", "Rol", "Status"]}>
                {members.map((m) => (
                  <tr key={m.id} className="hover:bg-slate-50">
                    <Td>
                      <Link href={`/leden/${m.id}`} className="font-medium hover:underline">
                        {m.name}
                      </Link>
                      {m.sensitive && (
                        <span title="Gevoelige informatie vastgelegd — alleen zichtbaar voor de trainers">
                          <ShieldAlert className="ml-1.5 inline size-3.5 text-red-500" />
                        </span>
                      )}
                    </Td>
                    <Td className="font-mono text-xs text-slate-600">{m.lidnummer}</Td>
                    <Td className="text-slate-600">{m.roles.map((r) => ROLE_LABEL[r]).join(", ")}</Td>
                    <Td>
                      <Badge tone={MEMBER_STATUS[m.status].tone}>{MEMBER_STATUS[m.status].label}</Badge>
                    </Td>
                  </tr>
                ))}
              </Table>
            )}
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader title="Staf" />
            <dl className="space-y-3 p-5 text-sm">
              <div>
                <dt className="text-xs text-slate-500">Trainer{team.trainers.length > 1 ? "s" : ""}</dt>
                <dd className="font-medium">{team.trainers.length ? team.trainers.join(", ") : "Vacature"}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Teammanager</dt>
                <dd className="font-medium">{team.teamManager ?? "—"}</dd>
              </div>
            </dl>
          </Card>
          <Card>
            <CardHeader title="Trainingsschema" />
            <ul className="divide-y divide-slate-100">
              {team.training.map((s) => (
                <li key={s.day + s.start} className="flex justify-between px-5 py-3 text-sm">
                  <span className="font-medium">{DAY_LONG[s.day]}</span>
                  <span className="tabular-nums text-slate-600">
                    {s.start}–{s.end} · {s.field}
                  </span>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
    </>
  );
}
