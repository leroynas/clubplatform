import Link from "next/link";
import { Download, Search, ShieldAlert, UserPlus } from "lucide-react";
import { getSession } from "@/lib/session";
import { requireMockData } from "@/lib/mock";
import { CONTRIBUTION_STATUS, MEMBER_STATUS, ROLE_LABEL, maskEmail } from "@/lib/mock/format";
import { Badge, Card, MockNotice, PageHeader, StatCard, Table, Td, buttonStyles } from "@/components/ui";

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export default async function LedenPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const { club } = await getSession();
  const data = requireMockData(club.slug);
  const sp = await searchParams;
  const q = one(sp.q).trim().toLowerCase();
  const team = one(sp.team);
  const status = one(sp.status);

  const teamById = new Map(data.teams.map((t) => [t.id, t]));
  const contributionById = new Map(data.contributions.map((c) => [c.memberId, c]));

  const members = data.members
    .filter((m) => {
      if (team && (team === "geen" ? m.teamId !== null : m.teamId !== team)) return false;
      if (status && m.status !== status) return false;
      if (!q) return true;
      const haystack = [m.name, m.lidnummer, m.guardian?.name, m.teamId && teamById.get(m.teamId)?.name]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    })
    .sort((a, b) => a.name.localeCompare(b.name, "nl"));

  const youth = data.members.filter((m) => m.teamId && teamById.get(m.teamId)?.category === "jeugd").length;
  const newOrTrial = data.members.filter((m) => m.status === "nieuw" || m.status === "proeflid").length;
  const filtered = q || team || status;

  return (
    <>
      <PageHeader
        title="Leden"
        description={`Ledenbestand ${club.name} · Sportlink (${data.info.federation}) is leidend`}
        actions={
          <>
            <button type="button" className={buttonStyles.secondary}>
              <Download className="size-4" /> Sportlink-import
            </button>
            <button type="button" className={buttonStyles.primary}>
              <UserPlus className="size-4" /> Lid toevoegen
            </button>
          </>
        }
      />
      <MockNotice />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Leden totaal" value={data.info.totalMembers} hint={`Seizoen ${data.info.season}`} />
        <StatCard label="Teams" value={data.teams.length} />
        <StatCard label="Jeugdleden in selectie" value={youth} hint={`van ${data.members.length} getoond`} tone="blue" />
        <StatCard label="Nieuw & proefleden" value={newOrTrial} hint="Instroom dit seizoen" tone="purple" />
      </div>

      <Card className="mt-6">
        <form className="flex flex-wrap items-center gap-2 border-b border-slate-100 p-4" action="/leden">
          <div className="relative min-w-60 flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
            <input
              name="q"
              defaultValue={one(sp.q)}
              placeholder="Zoek op naam, lidnummer, ouder of team…"
              className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm outline-none focus:border-slate-500 focus:ring-2 focus:ring-slate-200"
            />
          </div>
          <select
            name="team"
            defaultValue={team}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700"
          >
            <option value="">Alle teams</option>
            {data.teams.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
            <option value="geen">Geen team</option>
          </select>
          <select
            name="status"
            defaultValue={status}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700"
          >
            <option value="">Alle statussen</option>
            {Object.entries(MEMBER_STATUS).map(([value, s]) => (
              <option key={value} value={value}>
                {s.label}
              </option>
            ))}
          </select>
          <button className={buttonStyles.secondary}>Filteren</button>
          {filtered && (
            <Link href="/leden" className={buttonStyles.ghost}>
              Wissen
            </Link>
          )}
        </form>

        <Table head={["Naam", "Lidnummer", "Team", "Rol", "Status", "Contact", "Contributie"]}>
          {members.map((m) => {
            const t = m.teamId ? teamById.get(m.teamId) : undefined;
            const c = contributionById.get(m.id);
            return (
              <tr key={m.id} className="hover:bg-slate-50">
                <Td>
                  <Link href={`/leden/${m.id}`} className="font-medium text-slate-900 hover:underline">
                    {m.name}
                  </Link>
                  <p className="text-xs text-slate-500">
                    {m.birthYear}
                    {m.guardian && ` · ${m.guardian.relation}: ${m.guardian.name}`}
                  </p>
                </Td>
                <Td className="font-mono text-xs tabular-nums text-slate-600">{m.lidnummer}</Td>
                <Td>
                  {t ? (
                    <Link href={`/teams/${t.id}`} className="hover:underline">
                      {t.name}
                    </Link>
                  ) : (
                    <span className="text-slate-400">—</span>
                  )}
                </Td>
                <Td className="text-slate-600">{m.roles.map((r) => ROLE_LABEL[r]).join(", ")}</Td>
                <Td>
                  <div className="flex flex-wrap gap-1">
                    <Badge tone={MEMBER_STATUS[m.status].tone}>{MEMBER_STATUS[m.status].label}</Badge>
                    {m.sensitive && (
                      <Badge tone="red" className="gap-1">
                        <ShieldAlert className="size-3" /> Gevoelig
                      </Badge>
                    )}
                  </div>
                </Td>
                <Td className="text-xs text-slate-500">{maskEmail(m.guardian?.email ?? m.email)}</Td>
                <Td>
                  {c ? (
                    <Badge tone={CONTRIBUTION_STATUS[c.status].tone}>{CONTRIBUTION_STATUS[c.status].label}</Badge>
                  ) : (
                    <span className="text-xs text-slate-400">n.v.t.</span>
                  )}
                </Td>
              </tr>
            );
          })}
          {members.length === 0 && (
            <tr>
              <td colSpan={7} className="px-4 py-10 text-center text-sm text-slate-500">
                Geen leden gevonden{q && <> voor “{one(sp.q)}”</>}.
              </td>
            </tr>
          )}
        </Table>
        <p className="border-t border-slate-100 px-4 py-3 text-xs text-slate-500">
          {members.length} van {data.info.totalMembers} leden getoond (voorbeeldselectie). Contactgegevens zijn
          gemaskeerd; BSN en IBAN worden niet in het platform opgeslagen.
        </p>
      </Card>
    </>
  );
}
