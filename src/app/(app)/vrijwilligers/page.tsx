import Link from "next/link";
import { CalendarPlus, Mail, MapPin, UserPlus } from "lucide-react";
import { getSession } from "@/lib/session";
import { requireMockData } from "@/lib/mock";
import { SHIFT_ROLE, formatDate } from "@/lib/mock/format";
import { Badge, Card, CardHeader, MockNotice, PageHeader, StatCard, Table, Td, buttonStyles } from "@/components/ui";

export default async function VrijwilligersPage() {
  const { club } = await getSession();
  const data = requireMockData(club.slug);

  const openShifts = data.shifts.filter((s) => s.assignee === null);
  const filledShifts = data.shifts.filter((s) => s.assignee !== null);
  const active = data.volunteers.filter((v) => v.status === "actief");
  const newApps = data.applications.filter((a) => a.status === "nieuw");
  const memberIds = new Set(data.members.map((m) => m.id));

  return (
    <>
      <PageHeader
        title="Vrijwilligers"
        description={`Diensten en vrijwilligers · week ${data.week.number} (${data.week.label})`}
        actions={
          <>
            <button type="button" className={buttonStyles.secondary}>
              <UserPlus className="size-4" /> Vrijwilliger toevoegen
            </button>
            <button type="button" className={buttonStyles.primary}>
              <CalendarPlus className="size-4" /> Dienst aanmaken
            </button>
          </>
        }
      />
      <MockNotice />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Actieve vrijwilligers" value={active.length} hint={`${data.volunteers.length - active.length} met pauze`} />
        <StatCard label="Open diensten" value={openShifts.length} tone={openShifts.length ? "amber" : "green"} hint="Deze week" />
        <StatCard label="Ingevulde diensten" value={filledShifts.length} tone="green" hint={`van ${data.shifts.length}`} />
        <StatCard label="Nieuwe aanmeldingen" value={newApps.length} tone="blue" hint="Nog te beantwoorden" />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader title={`Open diensten (${openShifts.length})`} />
          <Table head={["Wanneer", "Dienst", "Rol", "Locatie", ""]}>
            {openShifts.map((s) => (
              <tr key={s.id} className="hover:bg-slate-50">
                <Td>
                  <p>{formatDate(s.date, "dagkort")}</p>
                  <p className="text-xs tabular-nums text-slate-500">
                    {s.start}–{s.end}
                  </p>
                </Td>
                <Td className="font-medium">{s.title}</Td>
                <Td>
                  <Badge tone={SHIFT_ROLE[s.role].tone}>{SHIFT_ROLE[s.role].label}</Badge>
                </Td>
                <Td className="text-slate-600">{s.location}</Td>
                <Td className="text-right">
                  <button type="button" className={`${buttonStyles.secondary} px-2.5 py-1 text-xs`}>
                    Inplannen
                  </button>
                </Td>
              </tr>
            ))}
          </Table>
        </Card>

        <Card>
          <CardHeader title="Nieuwe aanmeldingen" />
          <ul className="divide-y divide-slate-100">
            {data.applications.map((a) => (
              <li key={a.id} className="space-y-2 px-5 py-4 text-sm">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-medium">{a.name}</p>
                    <p className="text-xs text-slate-500">
                      {formatDate(a.receivedAt)} · via {a.via}
                    </p>
                  </div>
                  <Badge tone={a.status === "nieuw" ? "blue" : "slate"}>
                    {a.status === "nieuw" ? "Nieuw" : "In gesprek"}
                  </Badge>
                </div>
                <div className="flex flex-wrap gap-1">
                  {a.interests.map((i) => (
                    <Badge key={i} tone="purple">
                      {i}
                    </Badge>
                  ))}
                </div>
                <p className="text-slate-600">
                  <span className="text-slate-500">Beschikbaar:</span> {a.availability}
                </p>
                {a.note && <p className="text-xs text-slate-500">{a.note}</p>}
                <div className="flex gap-2 pt-1">
                  {a.via === "e-mail" && (
                    <Link href="/inbox" className={`${buttonStyles.secondary} px-2.5 py-1 text-xs`}>
                      <Mail className="size-3.5" /> Bekijk mail
                    </Link>
                  )}
                  <button type="button" className={`${buttonStyles.primary} px-2.5 py-1 text-xs`}>
                    Uitnodigen
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader title={`Vrijwilligers (${data.volunteers.length})`} />
          <Table head={["Naam", "Rollen", "Diensten dit seizoen", "Actief sinds", "Status"]}>
            {data.volunteers.map((v) => (
              <tr key={v.id} className="hover:bg-slate-50">
                <Td className="font-medium">
                  {v.memberId && memberIds.has(v.memberId) ? (
                    <Link href={`/leden/${v.memberId}`} className="hover:underline">
                      {v.name}
                    </Link>
                  ) : (
                    <>
                      {v.name} <span className="text-xs font-normal text-slate-400">(geen lid)</span>
                    </>
                  )}
                </Td>
                <Td>
                  <div className="flex flex-wrap gap-1">
                    {v.roles.map((r) => (
                      <Badge key={r} tone={SHIFT_ROLE[r].tone}>
                        {SHIFT_ROLE[r].label}
                      </Badge>
                    ))}
                  </div>
                </Td>
                <Td className="tabular-nums">{v.shiftsThisSeason}</Td>
                <Td className="text-slate-600">{v.since}</Td>
                <Td>
                  <Badge tone={v.status === "actief" ? "green" : "slate"}>
                    {v.status === "actief" ? "Actief" : "Pauze"}
                  </Badge>
                </Td>
              </tr>
            ))}
          </Table>
        </Card>

        <Card>
          <CardHeader title="Ingeplande diensten" />
          <ul className="divide-y divide-slate-100">
            {filledShifts.map((s) => (
              <li key={s.id} className="px-5 py-3 text-sm">
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate font-medium">{s.assignee}</p>
                  <Badge tone={SHIFT_ROLE[s.role].tone}>{SHIFT_ROLE[s.role].label}</Badge>
                </div>
                <p className="truncate text-xs text-slate-600">{s.title}</p>
                <p className="flex items-center gap-1 text-xs text-slate-500">
                  {formatDate(s.date, "dagkort")} · {s.start}–{s.end} · <MapPin className="size-3" /> {s.location}
                </p>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </>
  );
}
