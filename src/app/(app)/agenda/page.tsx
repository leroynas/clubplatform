import Link from "next/link";
import { AlertTriangle, ChevronLeft, ChevronRight, MapPin, Plus, UserX } from "lucide-react";
import { getSession } from "@/lib/session";
import { requireMockData } from "@/lib/mock";
import { addDays } from "@/lib/mock/build";
import { formatDate } from "@/lib/mock/format";
import { Badge, Card, MockNotice, PageHeader, StatCard, buttonStyles, cn } from "@/components/ui";

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

const TYPES = [
  { value: "", label: "Alles" },
  { value: "training", label: "Trainingen" },
  { value: "wedstrijd", label: "Wedstrijden" },
] as const;

export default async function AgendaPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const { club } = await getSession();
  const data = requireMockData(club.slug);
  const sp = await searchParams;
  const type = one(sp.type);
  const team = one(sp.team);

  const teamById = new Map(data.teams.map((t) => [t.id, t]));
  const events = data.events.filter(
    (e) => (!type || e.kind === type) && (!team || e.teamId === team),
  );
  const days = Array.from({ length: 7 }, (_, i) => addDays(data.week.start, i));

  const all = data.events;
  const openReferees = all.filter((e) => e.kind === "wedstrijd" && e.home && e.referee === null).length;
  const absences = all.reduce((n, e) => n + (e.absences ?? 0), 0);

  const href = (next: { type?: string; team?: string }) => {
    const p = new URLSearchParams();
    const t = next.type ?? type;
    const tm = next.team ?? team;
    if (t) p.set("type", t);
    if (tm) p.set("team", tm);
    const s = p.toString();
    return s ? `/agenda?${s}` : "/agenda";
  };

  return (
    <>
      <PageHeader
        title="Trainingen & wedstrijden"
        description={`${data.info.sportpark} · ${data.info.fields.map((f) => f.name).join(", ")}`}
        actions={
          <>
            <div className="flex items-center rounded-lg border border-slate-300 bg-white shadow-sm">
              <button type="button" className="px-2 py-2 text-slate-500 hover:text-slate-900" aria-label="Vorige week">
                <ChevronLeft className="size-4" />
              </button>
              <span className="px-2 text-sm font-medium">
                Week {data.week.number} · {data.week.label}
              </span>
              <button type="button" className="px-2 py-2 text-slate-500 hover:text-slate-900" aria-label="Volgende week">
                <ChevronRight className="size-4" />
              </button>
            </div>
            <button type="button" className={buttonStyles.primary}>
              <Plus className="size-4" /> Activiteit
            </button>
          </>
        }
      />
      <MockNotice />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Trainingen" value={all.filter((e) => e.kind === "training").length} />
        <StatCard label="Wedstrijden" value={all.filter((e) => e.kind === "wedstrijd").length} hint={`${all.filter((e) => e.kind === "wedstrijd" && e.home).length} thuis`} tone="green" />
        <StatCard label="Scheidsrechter nog in te delen" value={openReferees} tone={openReferees ? "amber" : "green"} hint={openReferees ? "Thuiswedstrijden" : "Alles ingedeeld"} />
        <StatCard label="Afmeldingen" value={absences} hint="Trainingen deze week" tone="blue" />
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-2">
        <div className="flex rounded-lg border border-slate-200 bg-white p-0.5">
          {TYPES.map((t) => (
            <Link
              key={t.value}
              href={href({ type: t.value })}
              className={cn(
                "rounded-md px-3 py-1.5 text-sm font-medium",
                type === t.value ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100",
              )}
            >
              {t.label}
            </Link>
          ))}
        </div>
        <div className="flex flex-wrap gap-1">
          <Link
            href={href({ team: "" })}
            className={cn(
              "rounded-md px-2.5 py-1 text-xs font-medium ring-1 ring-inset",
              !team ? "bg-slate-900 text-white ring-slate-900" : "bg-white text-slate-600 ring-slate-200 hover:bg-slate-50",
            )}
          >
            Alle teams
          </Link>
          {data.teams.map((t) => (
            <Link
              key={t.id}
              href={href({ team: t.id })}
              className={cn(
                "rounded-md px-2.5 py-1 text-xs font-medium ring-1 ring-inset",
                team === t.id ? "bg-slate-900 text-white ring-slate-900" : "bg-white text-slate-600 ring-slate-200 hover:bg-slate-50",
              )}
            >
              {t.name}
            </Link>
          ))}
        </div>
      </div>

      <div className="mt-4 space-y-4">
        {days.map((day) => {
          const items = events.filter((e) => e.date === day);
          return (
            <Card key={day}>
              <div className="flex items-center justify-between border-b border-slate-100 px-5 py-2.5">
                <h2 className="text-sm font-semibold text-slate-700">{formatDate(day, "dag")}</h2>
                <span className="text-xs text-slate-400">{items.length || "Geen"} activiteit{items.length === 1 ? "" : "en"}</span>
              </div>
              {items.length > 0 && (
                <ul className="divide-y divide-slate-100">
                  {items.map((e) => {
                    const t = teamById.get(e.teamId);
                    return (
                      <li key={e.id} className="grid grid-cols-[6rem_1fr] gap-x-4 gap-y-1 px-5 py-3 text-sm md:grid-cols-[6rem_7rem_1fr_9rem_13rem] md:items-center">
                        <span className="tabular-nums font-medium">
                          {e.start}–{e.end}
                        </span>
                        <span>
                          <Badge tone={e.kind === "wedstrijd" ? "green" : "blue"}>
                            {e.kind === "wedstrijd" ? "Wedstrijd" : "Training"}
                          </Badge>
                        </span>
                        <div className="col-span-2 min-w-0 md:col-span-1">
                          <p className="truncate font-medium">
                            <Link href={`/teams/${e.teamId}`} className="hover:underline">
                              {t?.name}
                            </Link>
                            {e.kind === "wedstrijd" && (
                              <span className="font-normal text-slate-600">
                                {" "}
                                {e.home ? "–" : "@"} {e.opponent}
                              </span>
                            )}
                          </p>
                          {(e.note || e.absences) && (
                            <p className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                              {e.absences ? (
                                <span className="inline-flex items-center gap-1 text-amber-700">
                                  <UserX className="size-3" /> {e.absences} afgemeld
                                </span>
                              ) : null}
                              {e.note && (
                                <span className={cn(e.note.startsWith("Let op") && "text-red-700")}>{e.note}</span>
                              )}
                            </p>
                          )}
                        </div>
                        <span className="col-span-2 inline-flex items-center gap-1 text-slate-600 md:col-span-1">
                          <MapPin className="size-3.5 text-slate-400" /> {e.field}
                        </span>
                        <span className="col-span-2 text-xs md:col-span-1">
                          {e.kind === "training" ? (
                            <span className="text-slate-400">{t?.trainers.join(", ") || "—"}</span>
                          ) : !e.home ? (
                            <span className="text-slate-400">Scheidsrechter: thuisclub</span>
                          ) : e.referee === null ? (
                            <Badge tone="amber">
                              <AlertTriangle className="size-3" /> Scheidsrechter nog in te delen
                            </Badge>
                          ) : (
                            <span className="text-slate-600">Scheidsrechter: {e.referee}</span>
                          )}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </Card>
          );
        })}
      </div>
    </>
  );
}
