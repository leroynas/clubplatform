import Link from "next/link";
import { CalendarClock, ChevronRight, Plus, Trophy, UserRound, Users } from "lucide-react";
import { getSession } from "@/lib/session";
import { requireMockData, type Team } from "@/lib/mock";
import { formatDate, trainingSummary } from "@/lib/mock/format";
import { Badge, Card, MockNotice, PageHeader, buttonStyles } from "@/components/ui";

export default async function TeamsPage() {
  const { club } = await getSession();
  const data = requireMockData(club.slug);
  const groups: { label: string; teams: Team[] }[] = [
    { label: "Jeugd", teams: data.teams.filter((t) => t.category === "jeugd") },
    { label: "Senioren", teams: data.teams.filter((t) => t.category === "senioren") },
  ];
  const totalPlayers = data.teams.reduce((n, t) => n + t.players, 0);

  return (
    <>
      <PageHeader
        title="Teams"
        description={`${data.teams.length} teams · ${totalPlayers} spelers · seizoen ${data.info.season}`}
        actions={
          <button type="button" className={buttonStyles.primary}>
            <Plus className="size-4" /> Team toevoegen
          </button>
        }
      />
      <MockNotice />

      {groups.map((g) => (
        <section key={g.label} className="mb-8">
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">{g.label}</h2>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {g.teams.map((team) => {
              const match = data.events.find((e) => e.kind === "wedstrijd" && e.teamId === team.id);
              return (
                <Link key={team.id} href={`/teams/${team.id}`} className="group">
                  <Card className="h-full p-5 transition-shadow group-hover:shadow-md">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-lg font-semibold">{team.name}</p>
                        <p className="text-sm text-slate-500">{team.fullName}</p>
                      </div>
                      <ChevronRight className="size-5 text-slate-300 group-hover:text-slate-500" />
                    </div>
                    <dl className="mt-4 space-y-2 text-sm">
                      <Item icon={UserRound}>
                        {team.trainers.length > 0 ? team.trainers.join(", ") : "Geen trainer"}
                        {team.teamManager && <span className="text-slate-400"> · TM {team.teamManager}</span>}
                      </Item>
                      <Item icon={Users}>{team.players} spelers</Item>
                      <Item icon={CalendarClock}>{trainingSummary(team)}</Item>
                      <Item icon={Trophy}>{team.competition}</Item>
                    </dl>
                    <div className="mt-4 border-t border-slate-100 pt-3 text-xs text-slate-500">
                      {match ? (
                        <span className="flex flex-wrap items-center gap-2">
                          <Badge tone={match.home ? "green" : "slate"}>{match.home ? "Thuis" : "Uit"}</Badge>
                          <span >{formatDate(match.date, "dagkort")}</span> {match.start} vs{" "}
                          {match.opponent}
                        </span>
                      ) : (
                        "Geen wedstrijd deze week"
                      )}
                    </div>
                  </Card>
                </Link>
              );
            })}
          </div>
        </section>
      ))}
    </>
  );
}

function Item({ icon: Icon, children }: { icon: typeof Users; children: React.ReactNode }) {
  return (
    <div className="flex gap-2 text-slate-700">
      <Icon className="mt-0.5 size-4 shrink-0 text-slate-400" />
      <span>{children}</span>
    </div>
  );
}
