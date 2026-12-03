import Link from "next/link";
import { Bell, Download } from "lucide-react";
import { getSession } from "@/lib/session";
import { requireMockData, type ContributionStatus } from "@/lib/mock";
import { CONTRIBUTION_STATUS, euro, formatDate } from "@/lib/mock/format";
import { Badge, Card, CardHeader, MockNotice, PageHeader, StatCard, Table, Td, buttonStyles, cn } from "@/components/ui";

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export default async function ContributiePage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const { club } = await getSession();
  const data = requireMockData(club.slug);
  const raw = one((await searchParams).status);
  const status: ContributionStatus | "" = Object.hasOwn(CONTRIBUTION_STATUS, raw) ? (raw as ContributionStatus) : "";

  const memberById = new Map(data.members.map((m) => [m.id, m]));
  const teamById = new Map(data.teams.map((t) => [t.id, t]));
  const rows = data.contributions
    .filter((c) => !status || c.status === status)
    .map((c) => ({ ...c, member: memberById.get(c.memberId)! }))
    .sort((a, b) => {
      const order: ContributionStatus[] = ["open", "termijnregeling", "betaald", "vrijgesteld"];
      return order.indexOf(a.status) - order.indexOf(b.status) || a.member.name.localeCompare(b.member.name, "nl");
    });
  const plans = data.contributions
    .filter((c) => c.installments)
    .map((c) => ({ ...c, member: memberById.get(c.memberId)! }));

  const cs = data.contributionSummary;
  const pct = Math.round((cs.collected / cs.totalDue) * 100);
  const countBy = (s: ContributionStatus) => data.contributions.filter((c) => c.status === s).length;
  const filters: { value: ContributionStatus | ""; label: string; count: number }[] = [
    { value: "", label: "Alle", count: data.contributions.length },
    { value: "open", label: "Open", count: countBy("open") },
    { value: "termijnregeling", label: "Termijnregeling", count: countBy("termijnregeling") },
    { value: "betaald", label: "Betaald", count: countBy("betaald") },
    { value: "vrijgesteld", label: "Vrijgesteld", count: countBy("vrijgesteld") },
  ];

  return (
    <>
      <PageHeader
        title="Contributie"
        description={`Seizoen ${data.info.season} · ${club.name}`}
        actions={
          <>
            <button type="button" className={buttonStyles.secondary}>
              <Download className="size-4" /> Export
            </button>
            <button type="button" className={buttonStyles.primary}>
              <Bell className="size-4" /> Herinneringen klaarzetten
            </button>
          </>
        }
      />
      <MockNotice />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Te innen dit seizoen" value={euro(cs.totalDue, { round: true })} hint={`${data.info.totalMembers} leden`} />
        <StatCard label="Ontvangen" value={euro(cs.collected, { round: true })} hint={`${pct}% binnen`} tone="green" />
        <StatCard label="Openstaand" value={euro(cs.openAmount, { round: true })} hint={`${cs.openCount} leden`} tone="amber" />
        <StatCard label="Termijnregelingen" value={cs.plansCount} hint={`${euro(cs.plansRemaining, { round: true })} nog te ontvangen`} tone="blue" />
      </div>

      <Card className="mt-6 p-5">
        <div className="flex items-baseline justify-between text-sm">
          <span className="font-medium">Inningsvoortgang</span>
          <span className="tabular-nums text-slate-500">
            {euro(cs.collected, { round: true })} van {euro(cs.totalDue, { round: true })}
          </span>
        </div>
        <div className="mt-2 flex h-2.5 overflow-hidden rounded-full bg-slate-100">
          <div className="bg-emerald-500" style={{ width: `${(cs.collected / cs.totalDue) * 100}%` }} />
          <div className="bg-blue-400" style={{ width: `${(cs.plansRemaining / cs.totalDue) * 100}%` }} />
          <div className="bg-amber-400" style={{ width: `${(cs.openAmount / cs.totalDue) * 100}%` }} />
        </div>
        <div className="mt-3 flex flex-wrap gap-4 text-xs text-slate-500">
          <Legend className="bg-emerald-500" label="Ontvangen" />
          <Legend className="bg-blue-400" label="Lopende termijnregelingen" />
          <Legend className="bg-amber-400" label="Open" />
        </div>
      </Card>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <div className="flex flex-wrap gap-1 border-b border-slate-100 p-3">
            {filters.map((f) => (
              <Link
                key={f.value}
                href={f.value ? `/contributie?status=${f.value}` : "/contributie"}
                className={cn(
                  "rounded-md px-3 py-1.5 text-sm font-medium",
                  status === f.value ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100",
                )}
              >
                {f.label} <span className="ml-1 text-xs opacity-70">{f.count}</span>
              </Link>
            ))}
          </div>
          <Table head={["Lid", "Tarief", "Bedrag", "Betaald", "Status", "Vervaldatum"]}>
            {rows.map((r) => (
              <tr key={r.memberId} className="hover:bg-slate-50">
                <Td>
                  <Link href={`/leden/${r.member.id}`} className="font-medium hover:underline">
                    {r.member.name}
                  </Link>
                  <p className="text-xs text-slate-500">
                    {r.member.lidnummer}
                    {r.member.teamId && ` · ${teamById.get(r.member.teamId)?.name}`}
                    {r.member.guardian && ` · ${r.member.guardian.name}`}
                  </p>
                </Td>
                <Td className="text-slate-600">
                  {r.tariff}
                  <p className="text-xs text-slate-400">{r.method === "incasso" ? "Automatische incasso" : "Factuur"}</p>
                </Td>
                <Td className="tabular-nums">{euro(r.amount)}</Td>
                <Td className="tabular-nums text-slate-600">{euro(r.paid)}</Td>
                <Td>
                  <div className="flex flex-wrap gap-1">
                    <Badge tone={CONTRIBUTION_STATUS[r.status].tone}>{CONTRIBUTION_STATUS[r.status].label}</Badge>
                    {r.reminders ? (
                      <Badge tone="red">
                        {r.reminders} herinnering{r.reminders > 1 ? "en" : ""}
                      </Badge>
                    ) : null}
                  </div>
                  {r.note && <p className="mt-1 text-xs text-slate-500">{r.note}</p>}
                </Td>
                <Td className="text-slate-600">{formatDate(r.dueDate)}</Td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-sm text-slate-500">
                  Geen regels met deze status.
                </td>
              </tr>
            )}
          </Table>
          <p className="border-t border-slate-100 px-4 py-3 text-xs text-slate-500">
            {rows.length} regels uit de voorbeeldselectie · totalen hierboven gelden voor alle {data.info.totalMembers} leden.
            Rekeningnummers worden niet in het platform opgeslagen.
          </p>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader title={`Termijnregelingen (${plans.length})`} />
            <ul className="divide-y divide-slate-100">
              {plans.map((p) => {
                const i = p.installments!;
                return (
                  <li key={p.memberId} className="px-5 py-3 text-sm">
                    <div className="flex justify-between gap-2">
                      <Link href={`/leden/${p.member.id}`} className="font-medium hover:underline">
                        {p.member.name}
                      </Link>
                      <span className="tabular-nums text-slate-600">{euro(p.amount)}</span>
                    </div>
                    <div className="mt-2 flex gap-1">
                      {Array.from({ length: i.total }, (_, n) => (
                        <span
                          key={n}
                          className={cn("h-1.5 flex-1 rounded-full", n < i.paid ? "bg-blue-500" : "bg-slate-200")}
                        />
                      ))}
                    </div>
                    <p className="mt-1.5 text-xs text-slate-500">
                      {i.paid} van {i.total} termijnen à {euro(i.amountPer)}
                      {i.nextDate && ` · volgende ${formatDate(i.nextDate)}`}
                    </p>
                  </li>
                );
              })}
            </ul>
          </Card>

          <Card>
            <CardHeader title="Tarieven" />
            <ul className="divide-y divide-slate-100">
              {data.tariffs.map((t) => (
                <li key={t.label} className="flex justify-between px-5 py-2.5 text-sm">
                  <span className="text-slate-600">{t.label}</span>
                  <span className="font-medium tabular-nums">{euro(t.amount)}</span>
                </li>
              ))}
            </ul>
            <p className="border-t border-slate-100 px-5 py-3 text-xs text-slate-500">
              Kader (trainers/coaches) en clubscheidsrechters zijn vrijgesteld. Nieuwe leden betalen pro rata.
            </p>
          </Card>
        </div>
      </div>
    </>
  );
}

function Legend({ className, label }: { className: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className={cn("size-2.5 rounded-full", className)} /> {label}
    </span>
  );
}
